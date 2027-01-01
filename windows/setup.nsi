Unicode true
!include "MUI2.nsh"
Name "TOHI# 17.1"
OutFile "..\dist\TOHI-17.1-Windows-x64.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\TOHI Language"
SetCompressor zlib
!define MUI_ICON "tohi.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Arabic"
!define APP "Software\Microsoft\Windows\CurrentVersion\Uninstall\TOHI Language"
!define EXT "Software\Classes\.tohi"
!define PROG "Software\Classes\TOHI.Source"
Section
 SetOutPath "$INSTDIR"
 File "..\dist\tohi.exe"
 File "tohi.ico"
 File "TOHI CMD.cmd"
 File "..\LICENSE"
 File "..\dist\NODE-LICENSE"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortCut "$SMPROGRAMS\TOHI CMD.lnk" "$INSTDIR\TOHI CMD.cmd" "" "$INSTDIR\tohi.ico"
 WriteRegStr HKCU "${APP}" "DisplayName" "TOHI# Language Tools"
 WriteRegStr HKCU "${APP}" "DisplayVersion" "17.1.0"
 WriteRegStr HKCU "${APP}" "DisplayIcon" "$INSTDIR\tohi.ico"
 WriteRegStr HKCU "${APP}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 ReadRegStr $0 HKCU "${EXT}" ""
 StrCmp $0 "" 0 +2
 WriteRegStr HKCU "${EXT}" "" "TOHI.Source"
 WriteRegStr HKCU "${PROG}" "" "TOHI# Source File"
 WriteRegStr HKCU "${PROG}\DefaultIcon" "" '"$INSTDIR\tohi.ico",0'
 WriteRegStr HKCU "${PROG}\shell\open\command" "" '"$SYSDIR\notepad.exe" "%1"'
 WriteRegStr HKCU "${PROG}\shell\check" "" "Check with TOHI#"
 WriteRegStr HKCU "${PROG}\shell\check\command" "" '"$INSTDIR\tohi.exe" inspect "%1"'
 ClearErrors
 ReadRegStr $1 HKCU "${EXT}\ShellNew" "NullFile"
 IfErrors 0 +3
 WriteRegStr HKCU "${EXT}\ShellNew" "NullFile" ""
 WriteRegStr HKCU "${APP}" "OwnNew" "yes"
 WriteRegStr HKCU "Software\Classes\Directory\shell\TOHI.Project" "" "TOHI# project icon"
 WriteRegStr HKCU "Software\Classes\Directory\shell\TOHI.Project" "Icon" "$INSTDIR\tohi.ico"
 WriteRegStr HKCU "Software\Classes\Directory\shell\TOHI.Project\command" "" '"$INSTDIR\tohi.exe" folder "%1"'
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
Section "Uninstall"
 ReadRegStr $0 HKCU "${EXT}" ""
 StrCmp $0 "TOHI.Source" 0 +2
 DeleteRegValue HKCU "${EXT}" ""
 ReadRegStr $0 HKCU "${APP}" "OwnNew"
 StrCmp $0 "yes" 0 +2
 DeleteRegValue HKCU "${EXT}\ShellNew" "NullFile"
 DeleteRegKey /ifempty HKCU "${EXT}\ShellNew"
 DeleteRegKey /ifempty HKCU "${EXT}"
 DeleteRegKey HKCU "${PROG}"
 DeleteRegKey HKCU "Software\Classes\Directory\shell\TOHI.Project"
 DeleteRegKey HKCU "${APP}"
 Delete "$SMPROGRAMS\TOHI CMD.lnk"
 Delete "$INSTDIR\tohi.ico"
 Delete "$INSTDIR\tohi.exe"
 Delete "$INSTDIR\TOHI CMD.cmd"
 Delete "$INSTDIR\NODE-LICENSE"
 Delete "$INSTDIR\LICENSE"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
