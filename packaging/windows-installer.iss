; Inno Setup-script: maakt DMXDesk-Setup.exe van de map dist\DMXDesk (na packaging\bouw.py).
; Bouwen: iscc /DVersie=2.0.0 /DUitvoer=dist\uitvoer packaging\windows-installer.iss

#ifndef Versie
  #define Versie "2.0.0"
#endif
#ifndef Uitvoer
  #define Uitvoer "..\dist\uitvoer"
#endif

[Setup]
AppId={{7B0E5B3C-2F7D-4C44-9C1E-2D0A6B3F9D11}
AppName=DMXDesk
AppVersion={#Versie}
AppPublisher=DMXDesk
DefaultDirName={autopf}\DMXDesk
DefaultGroupName=DMXDesk
DisableProgramGroupPage=yes
OutputDir={#Uitvoer}
OutputBaseFilename=DMXDesk-{#Versie}-windows-installer
SetupIconFile=icoon.ico
UninstallDisplayIcon={app}\DMXDesk.exe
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
Source: "..\dist\DMXDesk\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[CustomMessages]
dutch.Bureaublad=Snelkoppeling op het bureaublad
english.Bureaublad=Shortcut on the desktop
dutch.Extra=Extra:
english.Extra=Additional:
dutch.Starten=DMXDesk starten
english.Starten=Start DMXDesk

[INI]
; welke taal er bij het installeren gekozen is: de app start dan in die taal (te wijzigen bij Instellingen)
Filename: "{app}\taal.ini"; Section: "dmxdesk"; Key: "taal"; String: "{language}"

[Icons]
Name: "{group}\DMXDesk"; Filename: "{app}\DMXDesk.exe"
Name: "{autodesktop}\DMXDesk"; Filename: "{app}\DMXDesk.exe"; Tasks: bureaublad

[Run]
Filename: "{app}\DMXDesk.exe"; Description: "{cm:Starten}"; Flags: nowait postinstall skipifsilent
