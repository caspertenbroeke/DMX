//! Testprogramma voor LumiBeat (Windows, "route A").
//!
//! Vraag: kan LumiBeat het geluid van één app (Spotify) opvangen terwijl die app zelf stil staat in de
//! volumemixer? Dan kan LumiBeat de muziek straks vertraagd zelf afspelen, zonder extra software.
//!
//! Het programma vangt drie keer 4 seconden het geluid van Spotify op:
//!   1. gewoon (Spotify hoorbaar)
//!   2. met Spotify gedempt (mute) in de volumemixer
//!   3. met het volume van Spotify op 0
//! en zet daarna alles terug zoals het was.

use std::collections::VecDeque;
use std::time::{Duration, Instant};

use wasapi::{initialize_mta, AudioClient, Direction, SampleType, StreamMode, WaveFormat};
use windows::core::Interface;
use windows::Win32::Media::Audio::{
    eConsole, eRender, IAudioSessionControl2, IAudioSessionManager2, IMMDeviceEnumerator, ISimpleAudioVolume,
    MMDeviceEnumerator,
};
use windows::Win32::System::Com::{CoCreateInstance, CLSCTX_ALL};
use windows::Win32::System::Diagnostics::ToolHelp::{
    CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
};

type Res<T> = Result<T, Box<dyn std::error::Error>>;

/// Alle processen met deze naam: (pid, ouder-pid).
fn processen(naam: &str) -> Vec<(u32, u32)> {
    let mut uit = Vec::new();
    unsafe {
        let Ok(snap) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else { return uit };
        let mut e = PROCESSENTRY32W { dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32, ..Default::default() };
        let mut ok = Process32FirstW(snap, &mut e).is_ok();
        while ok {
            let len = e.szExeFile.iter().position(|&c| c == 0).unwrap_or(e.szExeFile.len());
            let exe = String::from_utf16_lossy(&e.szExeFile[..len]);
            if exe.eq_ignore_ascii_case(naam) {
                uit.push((e.th32ProcessID, e.th32ParentProcessID));
            }
            ok = Process32NextW(snap, &mut e).is_ok();
        }
        let _ = windows::Win32::Foundation::CloseHandle(snap);
    }
    uit
}

/// De volumeregelaars (sessies) van deze processen op de standaard-luidspreker.
fn sessies(pids: &[u32]) -> Res<Vec<ISimpleAudioVolume>> {
    unsafe {
        let enumerator: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
        let apparaat = enumerator.GetDefaultAudioEndpoint(eRender, eConsole)?;
        let beheer: IAudioSessionManager2 = apparaat.Activate(CLSCTX_ALL, None)?;
        let lijst = beheer.GetSessionEnumerator()?;
        let mut uit = Vec::new();
        for i in 0..lijst.GetCount()? {
            let sessie = lijst.GetSession(i)?;
            let s2: IAudioSessionControl2 = sessie.cast()?;
            if pids.contains(&s2.GetProcessId().unwrap_or(0)) {
                uit.push(sessie.cast::<ISimpleAudioVolume>()?);
            }
        }
        Ok(uit)
    }
}

/// Vang `sec` seconden het geluid van proces `pid` (met kinderen) op; geeft het gemiddelde niveau (RMS).
fn opvangen(pid: u32, sec: f32) -> Res<f32> {
    let x = samples(pid, sec)?;
    Ok(rms(&x))
}

fn rms(x: &[f32]) -> f32 {
    if x.is_empty() { return 0.0; }
    (x.iter().map(|v| (*v as f64) * (*v as f64)).sum::<f64>() / x.len() as f64).sqrt() as f32
}

/// Deel van de samples (niet nul) dat precies op het 16-bit-raster ligt: ~0 = nauwkeurig (float), ~1 = afgerond.
fn op_raster(x: &[f32]) -> f32 {
    let niet_nul: Vec<&f32> = x.iter().filter(|v| v.abs() > 1e-9).collect();
    if niet_nul.is_empty() { return 1.0; }
    niet_nul.iter().filter(|v| { let s = ***v as f64 * 32768.0; (s - s.round()).abs() < 1e-3 }).count() as f32 / niet_nul.len() as f32
}

fn samples(pid: u32, sec: f32) -> Res<Vec<f32>> {
    let formaat = WaveFormat::new(32, 32, SampleType::Float, 48000, 2, None);
    let mut client = AudioClient::new_application_loopback_client(pid, true)?;
    client.initialize_client(&formaat, Direction::Capture,
        StreamMode::EventsShared { autoconvert: true, buffer_duration_hns: 0 }, None)?;
    let gebeurtenis = client.set_get_eventhandle()?;
    let opname = client.get_audiocaptureclient()?;
    let mut rij: VecDeque<u8> = VecDeque::new();
    let mut uit: Vec<f32> = Vec::new();
    client.start_stream()?;
    let einde = Instant::now() + Duration::from_secs_f32(sec);
    while Instant::now() < einde {
        if opname.get_next_packet_size()?.unwrap_or(0) > 0 {
            opname.read_from_device_to_deque(&mut rij)?;
            while rij.len() >= 4 {
                let b = [rij.pop_front().unwrap(), rij.pop_front().unwrap(), rij.pop_front().unwrap(), rij.pop_front().unwrap()];
                uit.push(f32::from_le_bytes(b));
            }
        }
        let _ = gebeurtenis.wait_for_event(200);
    }
    client.stop_stream()?;
    Ok(uit)
}

fn niveau(rms: f32) -> String {
    if rms <= 0.0 { "stilte".into() } else { format!("{:.1} dB", 20.0 * rms.log10()) }
}

fn wacht_op_enter() {
    println!("\nDruk op Enter om te sluiten.");
    let _ = std::io::stdin().read_line(&mut String::new());
}

fn test() -> Res<()> {
    println!("LumiBeat audiotest (route A)\n============================\n");
    let _ = initialize_mta();
    let spotify = processen("Spotify.exe");
    if spotify.is_empty() {
        println!("Spotify draait niet. Start Spotify, zet een nummer aan en start deze test opnieuw.");
        return Ok(());
    }
    let pids: Vec<u32> = spotify.iter().map(|p| p.0).collect();
    // het hoofdproces: het Spotify-proces waarvan de ouder geen Spotify is
    let hoofd = spotify.iter().find(|(_, ouder)| !pids.contains(ouder)).map(|p| p.0).unwrap_or(pids[0]);
    println!("Spotify gevonden (proces {hoofd}, {} processen).", pids.len());

    let regelaars = sessies(&pids)?;
    if regelaars.is_empty() {
        println!("Spotify staat niet in de volumemixer van de standaard-luidspreker.");
        println!("Zet een nummer aan in Spotify (afspelen, niet pauzeren) en start de test opnieuw.");
        return Ok(());
    }
    let oud: Vec<(bool, f32)> = regelaars.iter()
        .map(|r| unsafe { (r.GetMute().map(|b| b.as_bool()).unwrap_or(false), r.GetMasterVolume().unwrap_or(1.0)) })
        .collect();
    let terugzetten = || unsafe {
        for (r, (stil, vol)) in regelaars.iter().zip(&oud) {
            let _ = r.SetMute(*stil, std::ptr::null());
            let _ = r.SetMasterVolume(*vol, std::ptr::null());
        }
    };

    println!("\nZorg dat Spotify nu muziek afspeelt. De test duurt ongeveer 25 seconden.\n");
    std::thread::sleep(Duration::from_secs(2));

    print!("1/5  Gewoon opvangen ............ ");
    let a = opvangen(hoofd, 4.0)?;
    println!("{}", niveau(a));

    print!("2/5  Spotify gedempt (mute) ..... ");
    unsafe { for r in &regelaars { let _ = r.SetMute(true, std::ptr::null()); } }
    let b = opvangen(hoofd, 4.0);
    terugzetten();
    let b = b?;
    println!("{}", niveau(b));

    print!("3/5  Spotify-volume op 0 ........ ");
    unsafe { for r in &regelaars { let _ = r.SetMasterVolume(0.0, std::ptr::null()); } }
    let c = opvangen(hoofd, 4.0);
    terugzetten();
    let c = c?;
    println!("{}", niveau(c));
    // route A2: Spotify heel zacht (onhoorbaar); afwisselend vol/zacht meten op hetzelfde stuk muziek
    let mut zacht = Vec::new();
    for (stapnr, vol) in [(4, 0.01f32), (5, 0.001f32)] {
        print!("{stapnr}/5  Spotify op {:.1} % (10x wisselen) ", vol * 100.0);
        let (mut verh, mut raster) = (Vec::new(), Vec::new());
        for _ in 0..10 {
            unsafe { for r in &regelaars { let _ = r.SetMasterVolume(oud[0].1, std::ptr::null()); } }
            std::thread::sleep(Duration::from_millis(120));
            let v = samples(hoofd, 0.35)?;
            unsafe { for r in &regelaars { let _ = r.SetMasterVolume(vol, std::ptr::null()); } }
            std::thread::sleep(Duration::from_millis(120));
            let z = samples(hoofd, 0.35)?;
            if rms(&v) > 0.001 && rms(&z) > 0.0 { verh.push(rms(&z) / rms(&v)); raster.push(op_raster(&z)); }
            print!(".");
        }
        terugzetten();
        verh.sort_by(|a, b| a.partial_cmp(b).unwrap());
        let mediaan = verh.get(verh.len() / 2).copied().unwrap_or(0.0);
        let r = if raster.is_empty() { 1.0 } else { raster.iter().sum::<f32>() / raster.len() as f32 };
        println!(" verhouding {}, afgerond: {:.0} %", niveau(mediaan), r * 100.0);
        zacht.push((vol, mediaan, r));
    }
    println!("\n(Spotify staat weer zoals het was.)\n");

    let hoorbaar = |x: f32| a > 0.0 && x > a * 0.5;
    if a <= 0.001 {
        println!("RESULTAAT: geen muziek opgevangen bij stap 1. Speelde Spotify wel? Probeer het opnieuw.");
    } else if hoorbaar(b) || hoorbaar(c) {
        println!("RESULTAAT: ROUTE A WERKT! LumiBeat kan Spotify opvangen terwijl Spotify zelf stil staat.");
        println!("           (gedempt: {}, volume 0: {})", if hoorbaar(b) { "ja" } else { "nee" }, if hoorbaar(c) { "ja" } else { "nee" });
    } else if let Some((vol, verh, _)) = zacht.iter().rev().find(|(_, v, r)| *v > 0.0 && *r < 0.05) {
        println!("RESULTAAT: ROUTE A2 WERKT! Met Spotify op {:.1} % (onhoorbaar, {}) komt de muziek nauwkeurig binnen;", vol * 100.0, niveau(*verh));
        println!("           LumiBeat kan hem dan weer versterken zonder kwaliteitsverlies.");
    } else {
        println!("RESULTAAT: route A en A2 werken niet: het zachte geluid komt afgerond (16-bit) of niet binnen.");
    }
    println!("\nStuur dit hele venster (screenshot of kopie) naar Casper.");
    Ok(())
}

/// 16-bit stereo WAV (48 kHz) schrijven, met versterking en begrenzing.
fn schrijf_wav(pad: &std::path::Path, x: &[f32], versterking: f32) -> Res<()> {
    use std::io::Write;
    let data: Vec<u8> = x.iter()
        .flat_map(|v| (((v * versterking).clamp(-1.0, 1.0) * 32767.0).round() as i16).to_le_bytes()).collect();
    let mut f = std::fs::File::create(pad)?;
    let (sr, kan, bits) = (48000u32, 2u16, 16u16);
    f.write_all(b"RIFF")?; f.write_all(&(36 + data.len() as u32).to_le_bytes())?; f.write_all(b"WAVEfmt ")?;
    f.write_all(&16u32.to_le_bytes())?; f.write_all(&1u16.to_le_bytes())?; f.write_all(&kan.to_le_bytes())?;
    f.write_all(&sr.to_le_bytes())?; f.write_all(&(sr * kan as u32 * bits as u32 / 8).to_le_bytes())?;
    f.write_all(&(kan * bits / 8).to_le_bytes())?; f.write_all(&bits.to_le_bytes())?;
    f.write_all(b"data")?; f.write_all(&(data.len() as u32).to_le_bytes())?; f.write_all(&data)?;
    Ok(())
}

/// Opname om te luisteren: 10 s gewoon, en 10 s met Spotify op 0,1 % die weer versterkt wordt.
fn opname() -> Res<()> {
    println!("LumiBeat geluidstest: zo klinkt het straks\n==========================================\n");
    let _ = initialize_mta();
    let spotify = processen("Spotify.exe");
    if spotify.is_empty() {
        println!("Spotify draait niet. Start Spotify, zet een nummer aan en start deze test opnieuw.");
        return Ok(());
    }
    let pids: Vec<u32> = spotify.iter().map(|p| p.0).collect();
    let hoofd = spotify.iter().find(|(_, ouder)| !pids.contains(ouder)).map(|p| p.0).unwrap_or(pids[0]);
    let regelaars = sessies(&pids)?;
    if regelaars.is_empty() {
        println!("Spotify speelt niets af. Zet een nummer aan en start de test opnieuw.");
        return Ok(());
    }
    let oud: Vec<f32> = regelaars.iter().map(|r| unsafe { r.GetMasterVolume().unwrap_or(1.0) }).collect();
    let zet = |v: Option<f32>| unsafe { for (r, o) in regelaars.iter().zip(&oud) { let _ = r.SetMasterVolume(v.unwrap_or(*o), std::ptr::null()); } };
    let map = std::env::current_exe()?.parent().map(|p| p.to_path_buf()).unwrap_or_default();
    const ZACHT: f32 = 0.001;

    println!("Zorg dat Spotify nu muziek afspeelt. De test duurt ongeveer 30 seconden.\n");
    std::thread::sleep(Duration::from_secs(2));
    print!("Versterking meten (Spotify wisselt even tussen hard en zacht) ");
    let mut verh = Vec::new();
    for _ in 0..6 {
        zet(None); std::thread::sleep(Duration::from_millis(120));
        let v = samples(hoofd, 0.35)?;
        zet(Some(ZACHT)); std::thread::sleep(Duration::from_millis(120));
        let z = samples(hoofd, 0.35)?;
        if rms(&v) > 0.001 && rms(&z) > 0.0 { verh.push(rms(&z) / rms(&v)); }
        print!(".");
    }
    zet(None);
    verh.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let versterking = verh.get(verh.len() / 2).map(|v| 1.0 / v).unwrap_or(1.0 / ZACHT);
    println!(" x{:.0}", versterking);

    print!("1/2  10 s opnemen, gewoon ................. ");
    let a = samples(hoofd, 10.0)?;
    schrijf_wav(&map.join("1-origineel.wav"), &a, 1.0)?;
    println!("klaar");
    print!("2/2  10 s opnemen, Spotify op 0,1 % ........ ");
    zet(Some(ZACHT));
    let b = samples(hoofd, 10.0);
    zet(None);
    let b = b?;
    schrijf_wav(&map.join("2-via-lumibeat.wav"), &b, versterking)?;
    println!("klaar (x{:.0} versterkt)", versterking);
    println!("\n(Spotify staat weer zoals het was.)\n");
    println!("De bestanden staan in: {}", map.display());
    println!("  1-origineel.wav     = zoals je Spotify nu hoort");
    println!("  2-via-lumibeat.wav  = zoals LumiBeat het straks afspeelt");
    let _ = std::process::Command::new("explorer").arg(&map).spawn();
    Ok(())
}

fn main() {
    if let Err(e) = opname() {
        println!("\nFOUT: {e}");
        println!("Stuur dit venster (screenshot) naar Casper.");
    }
    wacht_op_enter();
}

#[allow(dead_code)]
fn route_test() {
    if let Err(e) = test() {
        println!("\nFOUT: {e}");
        println!("Stuur dit venster (screenshot) naar Casper.");
    }
    wacht_op_enter();
}
