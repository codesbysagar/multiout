; Inno Setup Script for Multiout (Windows 64-bit)
; To compile: iscc installer\multiout.iss

#define MyAppName "Multiout"
#ifndef MyAppVersion
  #define MyAppVersion "1.2.0"
#endif
#define MyAppPublisher "codesbysagar"
#define MyAppURL "https://github.com/codesbysagar/multiout"
#define MyAppExeName "multiout.exe"

[Setup]
AppId={{9F571243-7D4C-4D2A-98C3-25A128B237CE}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
PrivilegesRequired=admin
OutputDir=..\bin
OutputBaseFilename=multiout_windows_setup_v{#MyAppVersion}_amd64
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64compatible
ArchitecturesAllowed=x64compatible
UninstallDisplayIcon={app}\{#MyAppExeName}

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "vbcable"; Description: "Download and install VB-Audio Virtual Cable (recommended for Windows audio routing)"; GroupDescription: "Audio Drivers:"; Check: not IsVBCableInstalled

[Files]
Source: "..\bin\{#MyAppExeName}"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\internal\ui\multiout-logo-rounded.png"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[Messages]
WelcomeLabel2=This will install Multiout on your computer.%n%nSimultaneous Multi-Device Audio Output with Real-Time Drift Compensation.%n%nNote: For seamless Windows audio capture without duplicate playback on your default speakers, this installer can automatically download and set up VB-Audio Virtual Cable.

[Code]
var
  VBCableInstalledNow: Boolean;

function IsVBCableInstalled(): Boolean;
begin
  Result := RegKeyExists(HKEY_LOCAL_MACHINE, 'SYSTEM\CurrentControlSet\Services\VBAudioVACWDM');
end;

function NeedRestart(): Boolean;
begin
  Result := VBCableInstalledNow;
end;

procedure InstallVBCable();
var
  TempDir, PsScript, Params: String;
  ResultCode: Integer;
begin
  TempDir := ExpandConstant('{tmp}\vbcable');
  PsScript := ExpandConstant('{tmp}\install_vbcable.ps1');

  SaveStringToFile(PsScript,
    '$ErrorActionPreference = "Stop"' + #13#10 +
    '$zipPath = "' + ExpandConstant('{tmp}\vbcable.zip') + '"' + #13#10 +
    '$extractDir = "' + TempDir + '"' + #13#10 +
    '$urls = @(' + #13#10 +
    '  "https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack46.zip",' + #13#10 +
    '  "https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack43.zip"' + #13#10 +
    ')' + #13#10 +
    '$downloaded = $false' + #13#10 +
    'foreach ($u in $urls) {' + #13#10 +
    '  try {' + #13#10 +
    '    Invoke-WebRequest -Uri $u -OutFile $zipPath -UseBasicParsing -TimeoutSec 60' + #13#10 +
    '    $downloaded = $true' + #13#10 +
    '    break' + #13#10 +
    '  } catch {}' + #13#10 +
    '}' + #13#10 +
    'if (-not $downloaded) { exit 2 }' + #13#10 +
    'Expand-Archive -Path $zipPath -DestinationPath $extractDir -Force' + #13#10 +
    '$setup = Get-ChildItem -Path $extractDir -Filter "VBCABLE_Setup_x64.exe" -Recurse | Select-Object -First 1' + #13#10 +
    'if (-not $setup) { exit 3 }' + #13#10 +
    '$p = Start-Process -FilePath $setup.FullName -ArgumentList "-i -h" -Verb RunAs -Wait -PassThru' + #13#10 +
    'exit $p.ExitCode' + #13#10,
    False
  );

  WizardForm.StatusLabel.Caption := 'Downloading and installing VB-Audio Virtual Cable...';
  Params := '-NoProfile -ExecutionPolicy Bypass -File "' + PsScript + '"';

  if Exec('powershell.exe', Params, '', SW_HIDE, ewWaitUntilTerminated, ResultCode) then
  begin
    if IsVBCableInstalled() then
    begin
      VBCableInstalledNow := True;
    end
    else if ResultCode <> 0 then
    begin
      MsgBox(
        'VB-Audio Virtual Cable could not be installed automatically (exit code ' + IntToStr(ResultCode) + ').' + #13#10 +
        'Multiout has been installed, and you can install VB-Cable manually later from https://vb-audio.com/Cable/',
        mbInformation, MB_OK
      );
    end;
  end
  else
  begin
    MsgBox(
      'Unable to launch PowerShell to download VB-Audio Virtual Cable.' + #13#10 +
      'You can install VB-Cable manually later from https://vb-audio.com/Cable/',
      mbInformation, MB_OK
    );
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) and WizardIsTaskSelected('vbcable') and (not IsVBCableInstalled()) then
  begin
    InstallVBCable();
  end;
end;
