#!/bin/sh
# Run with repository administration access if GitHub App settings prohibit editing About.
set -eu
gh api --method PATCH repos/var67221/tohi-lang -f description='TOHI# Programming Language · Write code in English, Arabic and Iraqi Arabic. Bytecode VM, native Linux x86-64 compiler, creative coding, CLI, VS Code, LSP, AI skills and MCP. لغة برمجة تدعم العربية واللهجة العراقية والإنجليزية.' -f homepage=https://tohi-xs-code.pages.dev/ --silent
gh api --method PUT repos/var67221/tohi-lang/topics -f 'names[]=tohi' -f 'names[]=programming-language' -f 'names[]=arabic' -f 'names[]=iraqi-arabic' -f 'names[]=bytecode-vm' -f 'names[]=creative-coding' -f 'names[]=compiler' -f 'names[]=language-server' -f 'names[]=vscode-extension' -f 'names[]=x86-64' -f 'names[]=mcp-server' -f 'names[]=agent-skills' -f 'names[]=tree-sitter' -f 'names[]=arabic-programming' -f 'names[]=arabic-language' -f 'names[]=language-server-protocol' -f 'names[]=developer-tools' -f 'names[]=virtual-machine' --silent
