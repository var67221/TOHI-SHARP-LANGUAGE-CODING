Unicode true
!include "MUI2.nsh"
Name "TOHI XS CODE"
OutFile "..\dist\TOHI-XS-CODE-Setup-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\TOHI XS CODE"
SetCompressor /SOLID zlib
!define MUI_ICON "tohi.ico"
!define MUI_UNICON "tohi.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Arabic"
!define REGSUB "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOHI XS CODE"
Section
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File /r "..\dist\TOHI XS CODE\*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateDirectory "$SMPROGRAMS\TOHI XS CODE"
 CreateShortCut "$SMPROGRAMS\TOHI XS CODE\TOHI XS CODE.lnk" "$INSTDIR\TOHI XS CODE.exe"
 CreateShortCut "$SMPROGRAMS\TOHI XS CODE\TOHI CMD.lnk" "$INSTDIR\TOHI CMD.cmd" "" "$INSTDIR\TOHI XS CODE.exe"
 WriteRegStr HKCU "${REGSUB}" "DisplayName" "TOHI XS CODE"
 WriteRegStr HKCU "${REGSUB}" "DisplayIcon" "$INSTDIR\TOHI XS CODE.exe"
 WriteRegStr HKCU "${REGSUB}" "DisplayVersion" "16.0.0"
 WriteRegStr HKCU "${REGSUB}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 Delete "$SMPROGRAMS\TOHI XS CODE\TOHI XS CODE.lnk"
 Delete "$SMPROGRAMS\TOHI XS CODE\TOHI CMD.lnk"
 RMDir "$SMPROGRAMS\TOHI XS CODE"
 !include "..\dist\uninstall-files.nsh"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "${REGSUB}"
SectionEnd
