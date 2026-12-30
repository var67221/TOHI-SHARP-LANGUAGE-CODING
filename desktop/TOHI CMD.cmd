@echo off
setlocal
set "PATH=%~dp0;%PATH%"
cd /d "%USERPROFILE%"
title TOHI CMD
"%~dp0tohi.exe" help
"%SystemRoot%\System32\cmd.exe" /d /k
