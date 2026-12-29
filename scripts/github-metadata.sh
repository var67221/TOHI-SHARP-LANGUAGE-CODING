#!/bin/sh
# Run with repository administration access if GitHub App settings prohibit editing About.
set -eu
gh api --method PATCH repos/var67221/TOHI-SHARP-LANGUAGE-CODING -f description='TOHI# Programming Language — write programs in English, Arabic or Iraqi Arabic. CLI, bytecode VM, native Linux x86-64 compiler and creative coding tools.' -f homepage=https://tohi-82x.pages.dev/ --silent
gh api --method PUT repos/var67221/TOHI-SHARP-LANGUAGE-CODING/topics -f 'names[]=tohi' -f 'names[]=programming-language' -f 'names[]=arabic' -f 'names[]=iraqi-arabic' -f 'names[]=bytecode-vm' -f 'names[]=creative-coding' -f 'names[]=compiler' -f 'names[]=language-server' -f 'names[]=vscode-extension' -f 'names[]=x86-64' --silent
