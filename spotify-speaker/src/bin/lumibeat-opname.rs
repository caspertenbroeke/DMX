//! lumibeat-opname: "Muziek op deze computer" (Windows).
//!
//! Vangt het geluid van één app op (standaard Spotify) terwijl die app zelf onhoorbaar zacht staat (0,1 % in de
//! volumemixer), versterkt het weer (×1000, Windows mengt in float, dus zonder kwaliteitsverlies; getest met
//! tools/audiotest) en geeft het aan LumiBeat. LumiBeat speelt het een paar seconden later af: zo weet het licht
//! vooraf wat er komt, met elk Spotify-account en zonder extra software.
//!
//! Spreekt hetzelfde protocol als dmxdesk-spotify op stdout: per bericht 1 byte soort + u32 lengte (LE) + inhoud.
//!   'A' = geluid (16-bit stereo, little endian, met dither; samplerate = --sr), 'E' = gebeurtenis (JSON).
//! Commando's op stdin (één per regel): play, pause, playpause, next, prev (als mediatoetsen), volume <0-100>.
//! Gaat stdin dicht (LumiBeat is weg), dan zet hij het volume van de app terug en stopt hij.
//!
//! Argumenten: --app <naam.exe> (standaard Spotify.exe), --herstel <bestand> (oude volumes, voor na een crash),
//! --volume <0-100> (het volume van de speler in LumiBeat).

#[cfg(not(windows))]
fn main() {
    eprintln!("lumibeat-opname werkt alleen op Windows");
    std::process::exit(2);
}

#[cfg(windows)]
fn main() {
    win::main();
}

#[cfg(windows)]
mod win {
    use std::collections::{HashMap, VecDeque};
    use std::io::{self, BufRead, Write};
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::time::{Duration, Instant};

    use wasapi::{initialize_mta, AudioClient, Direction, SampleType, StreamMode, WaveFormat};
    use windows::core::Interface;
    use windows::Win32::Media::Audio::{
        eRender, IAudioSessionControl2, IAudioSessionManager2, IMMDeviceEnumerator, ISimpleAudioVolume,
        MMDeviceEnumerator, DEVICE_STATE_ACTIVE,
    };
    use windows::Win32::System::Com::{CoCreateInstance, CLSCTX_ALL};
    use windows::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
    };
    use windows::Win32::UI::Input::KeyboardAndMouse::{keybd_event, KEYEVENTF_KEYUP};

    /// Zo zacht zet LumiBeat de app (onhoorbaar, -60 dB); het geluid wordt met 1/ZACHT weer versterkt.
    const ZACHT: f32 = 0.001;
    /// Standaard-samplerate; LumiBeat geeft de echte mee (--sr), die van de luidspreker, zodat Windows niets hoeft om te rekenen.
    const SR: u32 = 48000;
    /// Zo lang geen geluid van de app (de app speelt niets af) = pauze.
    const STIL_IS_PAUZE: Duration = Duration::from_millis(350);

    type Res<T> = Result<T, Box<dyn std::error::Error>>;

    fn bericht(soort: u8, inhoud: &[u8]) {
        let mut uit = io::stdout().lock();
        let ok = uit.write_all(&[soort]).is_ok()
            && uit.write_all(&(inhoud.len() as u32).to_le_bytes()).is_ok()
            && uit.write_all(inhoud).is_ok()
            && uit.flush().is_ok();
        if !ok {
            STOP.store(true, Ordering::SeqCst); // LumiBeat luistert niet meer
        }
    }

    fn gebeurtenis(v: serde_json::Value) {
        bericht(b'E', v.to_string().as_bytes());
    }

    static STOP: AtomicBool = AtomicBool::new(false);

    /// Alle processen met deze naam: (pid, ouder-pid).
    fn processen(naam: &str) -> Vec<(u32, u32)> {
        let mut uit = Vec::new();
        unsafe {
            let Ok(snap) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else { return uit };
            let mut e = PROCESSENTRY32W { dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32, ..Default::default() };
            let mut ok = Process32FirstW(snap, &mut e).is_ok();
            while ok {
                let len = e.szExeFile.iter().position(|&c| c == 0).unwrap_or(e.szExeFile.len());
                if String::from_utf16_lossy(&e.szExeFile[..len]).eq_ignore_ascii_case(naam) {
                    uit.push((e.th32ProcessID, e.th32ParentProcessID));
                }
                ok = Process32NextW(snap, &mut e).is_ok();
            }
            let _ = windows::Win32::Foundation::CloseHandle(snap);
        }
        uit
    }

    /// De volumeregelaars van deze processen, op alle actieve uitgangen: (sleutel, pid, regelaar).
    fn sessies(pids: &[u32]) -> Vec<(String, u32, ISimpleAudioVolume)> {
        let mut uit = Vec::new();
        unsafe {
            let Ok(enumerator) = CoCreateInstance::<_, IMMDeviceEnumerator>(&MMDeviceEnumerator, None, CLSCTX_ALL) else {
                return uit;
            };
            let Ok(apparaten) = enumerator.EnumAudioEndpoints(eRender, DEVICE_STATE_ACTIVE) else { return uit };
            for a in 0..apparaten.GetCount().unwrap_or(0) {
                let Ok(apparaat) = apparaten.Item(a) else { continue };
                let id = apparaat.GetId().ok().and_then(|p| p.to_string().ok()).unwrap_or_default();
                let Ok(beheer) = apparaat.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None) else { continue };
                let Ok(lijst) = beheer.GetSessionEnumerator() else { continue };
                for i in 0..lijst.GetCount().unwrap_or(0) {
                    let Ok(sessie) = lijst.GetSession(i) else { continue };
                    let Ok(s2) = sessie.cast::<IAudioSessionControl2>() else { continue };
                    let pid = s2.GetProcessId().unwrap_or(0);
                    if pids.contains(&pid) {
                        if let Ok(v) = sessie.cast::<ISimpleAudioVolume>() {
                            uit.push((format!("{id}|{pid}|{i}"), pid, v));
                        }
                    }
                }
            }
        }
        uit
    }

    /// Onthoudt het oude volume van elke sessie die LumiBeat zacht zet, en zet het altijd terug.
    struct Volumes {
        oud: HashMap<String, (ISimpleAudioVolume, f32)>,
        herstel: Option<std::path::PathBuf>,
    }

    impl Volumes {
        fn zacht_zetten(&mut self, pids: &[u32]) {
            let mut nieuw = false;
            for (sleutel, _pid, v) in sessies(pids) {
                let bekend = self.oud.contains_key(&sleutel);
                let huidig = unsafe { v.GetMasterVolume().unwrap_or(1.0) };
                if !bekend {
                    // een sessie die al op ZACHT staat, komt van een vorige keer die niet netjes stopte: dan 100 %
                    let oud = if (huidig - ZACHT).abs() < 1e-5 { 1.0 } else { huidig };
                    self.oud.insert(sleutel.clone(), (v.clone(), oud));
                    nieuw = true;
                }
                if (huidig - ZACHT).abs() > 1e-5 {
                    unsafe { let _ = v.SetMasterVolume(ZACHT, std::ptr::null()); }
                }
            }
            if nieuw {
                self.bewaar();
            }
        }

        /// Voor als LumiBeat hard stopt: het oude volume per app staat in een bestand en wordt de volgende keer teruggezet.
        fn bewaar(&self) {
            if let Some(pad) = &self.herstel {
                let gem = self.oud.values().map(|(_, v)| *v).fold(0.0f32, f32::max);
                let _ = std::fs::write(pad, format!("{gem}\n"));
            }
        }

        /// Het volume dat de app had voordat LumiBeat hem zacht zette (1.0 als nog niets bekend is).
        fn oud_volume(&self) -> f32 {
            if self.oud.is_empty() {
                return 1.0;
            }
            self.oud.values().map(|(_, v)| *v).fold(0.0f32, f32::max).clamp(0.01, 1.0)
        }

        fn terugzetten(&mut self) {
            for (_, (v, oud)) in self.oud.drain() {
                unsafe { let _ = v.SetMasterVolume(oud, std::ptr::null()); }
            }
            if let Some(pad) = &self.herstel {
                let _ = std::fs::remove_file(pad);
            }
        }
    }

    impl Drop for Volumes {
        fn drop(&mut self) {
            self.terugzetten();
        }
    }

    /// Vorige keer niet netjes gestopt? Dan staan de sessies van de app nog op ZACHT: terugzetten.
    fn herstel_van_vorige_keer(app: &str, pad: &Option<std::path::PathBuf>) {
        let Some(pad) = pad else { return };
        let Ok(tekst) = std::fs::read_to_string(pad) else { return };
        let oud = tekst.trim().parse::<f32>().unwrap_or(1.0).clamp(0.01, 1.0);
        let pids: Vec<u32> = processen(app).iter().map(|p| p.0).collect();
        for (_, _, v) in sessies(&pids) {
            unsafe {
                if (v.GetMasterVolume().unwrap_or(1.0) - ZACHT).abs() < 1e-5 {
                    let _ = v.SetMasterVolume(oud, std::ptr::null());
                }
            }
        }
        let _ = std::fs::remove_file(pad);
    }

    fn mediatoets(vk: u8) {
        unsafe {
            keybd_event(vk, 0, Default::default(), 0);
            keybd_event(vk, 0, KEYEVENTF_KEYUP, 0);
        }
    }

    /// Commando's van LumiBeat (stdin). stdin dicht = stoppen.
    fn lees_commandos() {
        let stdin = io::stdin();
        for regel in stdin.lock().lines() {
            let Ok(regel) = regel else { break };
            let mut d = regel.split_whitespace();
            match d.next() {
                Some("play") | Some("pause") | Some("playpause") => mediatoets(0xB3), // VK_MEDIA_PLAY_PAUSE
                Some("next") => mediatoets(0xB0),                                      // VK_MEDIA_NEXT_TRACK
                Some("prev") => mediatoets(0xB1),                                      // VK_MEDIA_PREV_TRACK
                Some("volume") => {
                    if let Some(v) = d.next().and_then(|v| v.parse::<u32>().ok()) {
                        gebeurtenis(serde_json::json!({"t": "volume", "v": v.min(100)}));
                    }
                }
                _ => {}
            }
        }
        STOP.store(true, Ordering::SeqCst);
    }

    /// Snelle pseudo-willekeurige getallen 0..1 voor de dither (xorshift).
    struct Ruis(u64);

    impl Ruis {
        fn volgende(&mut self) -> f32 {
            self.0 ^= self.0 << 13;
            self.0 ^= self.0 >> 7;
            self.0 ^= self.0 << 17;
            (self.0 >> 40) as f32 / (1u64 << 24) as f32
        }
    }

    struct Opname {
        client: AudioClient,
        gebeurtenis: wasapi::Handle,
        opname: wasapi::AudioCaptureClient,
    }

    fn open_opname(pid: u32, sr: u32) -> Res<Opname> {
        let formaat = WaveFormat::new(32, 32, SampleType::Float, sr as usize, 2, None);
        let mut client = AudioClient::new_application_loopback_client(pid, true)?;
        client.initialize_client(&formaat, Direction::Capture,
            StreamMode::EventsShared { autoconvert: true, buffer_duration_hns: 0 }, None)?;
        let gebeurtenis = client.set_get_eventhandle()?;
        let opname = client.get_audiocaptureclient()?;
        client.start_stream()?;
        Ok(Opname { client, gebeurtenis, opname })
    }

    pub fn main() {
        let args: Vec<String> = std::env::args().collect();
        let arg = |naam: &str| args.iter().position(|a| a == naam).and_then(|i| args.get(i + 1)).cloned();
        let app = arg("--app").unwrap_or_else(|| "Spotify.exe".into());
        let herstel = arg("--herstel").map(std::path::PathBuf::from);
        let volume = arg("--volume").and_then(|v| v.parse::<u32>().ok()).unwrap_or(80).min(100);
        let sr = arg("--sr").and_then(|v| v.parse::<u32>().ok()).filter(|v| (8000..=192000).contains(v)).unwrap_or(SR);

        env_logger::Builder::new().filter_level(log::LevelFilter::Info).target(env_logger::Target::Stderr).init();
        let _ = initialize_mta();
        herstel_van_vorige_keer(&app, &herstel);
        let mut volumes = Volumes { oud: HashMap::new(), herstel };
        gebeurtenis(serde_json::json!({"t": "klaar", "volume": volume}));
        std::thread::spawn(lees_commandos);

        // zo hard als de app zelf klonk: zijn oude volume in de volumemixer, gedeeld door ZACHT
        let mut versterking = 1.0 / ZACHT;
        let mut opname: Option<(u32, Opname)> = None;
        let mut gevonden = false;
        let mut speelt = false;
        let mut laatste_geluid = Instant::now();
        let mut volgende_scan = Instant::now();
        let mut rij: VecDeque<u8> = VecDeque::new();
        let mut ruis = Ruis(0x9E37_79B9_7F4A_7C15);

        while !STOP.load(Ordering::SeqCst) {
            // elke halve seconde: staat de app er (nog), en staan al zijn sessies zacht?
            if Instant::now() >= volgende_scan {
                volgende_scan = Instant::now() + Duration::from_millis(500);
                let lijst = processen(&app);
                let pids: Vec<u32> = lijst.iter().map(|p| p.0).collect();
                let hoofd = lijst.iter().find(|(_, ouder)| !pids.contains(ouder)).map(|p| p.0);
                if hoofd.is_some() != gevonden {
                    gevonden = hoofd.is_some();
                    gebeurtenis(if gevonden { serde_json::json!({"t": "verbonden", "gebruiker": "", "app": app}) }
                                else { serde_json::json!({"t": "los"}) });
                }
                if !pids.is_empty() {
                    volumes.zacht_zetten(&pids);
                    versterking = volumes.oud_volume() / ZACHT;
                }
                if opname.as_ref().map(|(p, _)| Some(*p)) != Some(hoofd) {
                    opname = None;
                    if let Some(p) = hoofd {
                        match open_opname(p, sr) {
                            Ok(o) => opname = Some((p, o)),
                            Err(e) => log::warn!("opname van {app} lukt niet: {e}"),
                        }
                    }
                }
            }

            let Some((_, o)) = opname.as_mut() else {
                std::thread::sleep(Duration::from_millis(100));
                continue;
            };
            let _ = o.gebeurtenis.wait_for_event(100);
            let mut kreeg = false;
            loop {
                match o.opname.get_next_packet_size() {
                    Ok(Some(n)) if n > 0 => {}
                    Ok(_) => break,
                    Err(e) => { log::warn!("opname: {e}"); opname = None; break; }
                }
                if o.opname.read_from_device_to_deque(&mut rij).is_err() {
                    break;
                }
                kreeg = true;
            }
            if opname.is_none() {
                continue;
            }
            if kreeg {
                laatste_geluid = Instant::now();
                if !speelt {
                    speelt = true;
                    gebeurtenis(serde_json::json!({"t": "speelt"}));
                }
                let mut uit = Vec::with_capacity(rij.len() / 2);
                while rij.len() >= 4 {
                    let b = [rij.pop_front().unwrap(), rij.pop_front().unwrap(), rij.pop_front().unwrap(), rij.pop_front().unwrap()];
                    // naar 16-bit met TPDF-dither: de afrondingsruis wordt dan onhoorbare ruis in plaats van vervorming
                    let d = (ruis.volgende() - ruis.volgende()) / 32768.0;
                    let v = (f32::from_le_bytes(b) * versterking + d).clamp(-1.0, 1.0);
                    uit.extend_from_slice(&((v * 32767.0).round() as i16).to_le_bytes());
                }
                if !uit.is_empty() {
                    bericht(b'A', &uit);
                }
            } else if speelt && laatste_geluid.elapsed() > STIL_IS_PAUZE {
                speelt = false; // de app speelt niets meer af (pauze): LumiBeat stopt dan meteen met afspelen
                gebeurtenis(serde_json::json!({"t": "pauze"}));
            }
        }
        if let Some((_, o)) = opname.take() {
            let _ = o.client.stop_stream();
        }
        volumes.terugzetten();
    }
}
