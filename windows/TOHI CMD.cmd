@echo off
setlocal
set "PATH=%~dp0;%PATH%"
cd /d "%USERPROFILE%"
"%~dp0tohi.exe" version
"%SystemRoot%\System32\cmd.exe" /d /k
