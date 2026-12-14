; Inno Setup-script: maakt LumiBeat-Setup.exe van de map dist\LumiBeat (na packaging\bouw.py).
; Bouwen: iscc /DVersie=2.0.0 /DUitvoer=dist\uitvoer packaging\windows-installer.iss

#ifndef Versie
  #define Versie "2.0.0"
#endif
#ifndef Uitvoer
  #define Uitvoer "..\dist\uitvoer"
#endif

[Setup]
AppId={{7B0E5B3C-2F7D-4C44-9C1E-2D0A6B3F9D11}
AppName=LumiBeat
AppVersion={#Versie}
AppPublisher=LumiBeat
AppPublisherURL=https://lumibeat.nl
VersionInfoProductName=LumiBeat
VersionInfoProductVersion={#Versie}
VersionInfoVersion={#Versie}
VersionInfoDescription=LumiBeat installer
DefaultDirName={autopf}\LumiBeat
DefaultGroupName=LumiBeat
DisableProgramGroupPage=yes
OutputDir={#Uitvoer}
OutputBaseFilename=LumiBeat-{#Versie}-windows-installer
SetupIconFile=icoon.ico
UninstallDisplayIcon={app}\LumiBeat.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesInstallIn64BitMode=x64

[Languages]
Name: "dutch"; MessagesFile: "compiler:Languages\Dutch.isl"
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "bureaublad"; Description: "{cm:Bureaublad}"; GroupDescription: "{cm:Extra}"

[Files]
Source: "..\dist\LumiBeat\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[CustomMessages]
dutch.Bureaublad=Snelkoppeling op het bureaublad
english.Bureaublad=Shortcut on the desktop
dutch.Extra=Extra:
english.Extra=Additional:
dutch.Starten=LumiBeat starten
english.Starten=Start LumiBeat

[InstallDelete]
; de app heette eerst DMXDesk: oude programma en snelkoppelingen opruimen (je show blijft bewaard)
Type: files; Name: "{app}\DMXDesk.exe"
Type: files; Name: "{group}\DMXDesk.lnk"
Type: files; Name: "{autodesktop}\DMXDesk.lnk"

[INI]
; welke taal er bij het installeren gekozen is: de app start dan in die taal (te wijzigen bij Instellingen)
Filename: "{app}\taal.ini"; Section: "dmxdesk"; Key: "taal"; String: "{language}"

[Icons]
Name: "{group}\LumiBeat"; Filename: "{app}\LumiBeat.exe"
Name: "{autodesktop}\LumiBeat"; Filename: "{app}\LumiBeat.exe"; Tasks: bureaublad

[Run]
; Windows-firewall: Spotify (en de telefoon) moeten de app kunnen bereiken, ook op een netwerk dat op "Openbaar" staat.
; Alleen bij installeren voor alle gebruikers (dan zijn er beheerdersrechten); eerst oude regels weg, dan toevoegen.
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=""LumiBeat Spotify-speaker"""; Flags: runhidden; Check: IsAdminInstallMode
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""LumiBeat Spotify-speaker"" dir=in action=allow program=""{app}\_internal\dmxdesk\bin\dmxdesk-spotify.exe"" enable=yes profile=any"; Flags: runhidden; Check: IsAdminInstallMode
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=""LumiBeat"""; Flags: runhidden; Check: IsAdminInstallMode
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""LumiBeat"" dir=in action=allow program=""{app}\LumiBeat.exe"" enable=yes profile=any"; Flags: runhidden; Check: IsAdminInstallMode
Filename: "{app}\LumiBeat.exe"; Description: "{cm:Starten}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=""LumiBeat Spotify-speaker"""; Flags: runhidden; RunOnceId: "fw0"; Check: IsAdminInstallMode
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=""LumiBeat"""; Flags: runhidden; RunOnceId: "fw1"; Check: IsAdminInstallMode
