# TOHI# skills and compiler tools

Choose **project skills**, **MCP**, or both. The three skills are plain Markdown with example TOHI# source and focused reference files. They carry no credentials, executable hooks or global configuration. No marketplace installation is required.

## Skills

Install the [CLI archive](https://tohi-82x.pages.dev/downloads/) first and open a project folder. Choose a target in the table. Run `tohi skills install codex --dry-run` to inspect the planned files, then `tohi skills install codex` to write them. Use `tohi skills install codex tohi-native` for one skill. Existing edits and symbolic links are refused. Identical files are left untouched. Reopen the project or restart your assistant as required. If you installed a previous version, compare your edits before replacing any old folder.

| Target | Directory | Client documentation |
|---|---|---|
| codex | .agents/skills/ | [Codex](https://developers.openai.com/codex/skills/) |
| claude | .claude/skills/ | [Claude Code](https://code.claude.com/docs/en/skills) |
| copilot | .github/skills/ | [GitHub Copilot](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) |
| cursor | .cursor/skills/ | [Cursor](https://cursor.com/docs/context/skills) |
| gemini | .gemini/skills/ | [Gemini CLI](https://geminicli.com/docs/cli/skills/) |
| opencode | .opencode/skills/ | [OpenCode](https://opencode.ai/docs/skills/) |

For manual setup copy the subdirectories from skills/ into one destination above. Each contains SKILL.md, examples/ and references/. For the Claude Code local plugin, launch `claude --plugin-dir /absolute/path/to/ai` from the source tree, or point at the extracted skills kit containing .claude-plugin/plugin.json. Avoid installing both copies in the same project. Client/version support varies. Packaging and layout tests do not imply a store listing or a live session with each assistant.

## Local MCP server

Use `tohi mcp` or `tohi-mcp` over stdio. Merge just the relevant entries from [clients](clients/) into your client's configuration. VS Code can alternatively use the extension's opt-in MCP provider. Configure only one. Never paste secrets into source examples or enable project configs from untrusted repositories.

| Tool | Input | Result |
|---|---|---|
| tohi_check | source, optional files | Compiler stats or first diagnostic |
| tohi_native_check | source, optional files | Linux target, display kind and ELF byte count or rejection |
| tohi_format | source, optional files | Formatted text after verifying AST equivalence |
| tohi_bytecode | source, optional files | VM instructions, limited to 24,000 characters |
| tohi_reference | query | Keyword, built-in or library help |

Example input for tohi_check

```json
{"source":"USE \"./math.tohi\"\nSAY twice(7)","files":[{"path":"./math.tohi","source":"TEACH twice(x) = 2 * x"}]}
```

The read-only server exposes fixed reference resources under tohi://skills/ and tohi://lib/. It does not walk a workspace, load a source file from a path, use a network service, run a program or return an executable. It reads only bundled assets and the text you send. The host client controls how supplied code is stored or transmitted. Source limit 65,536 UTF-16 units per file, 32 libraries, 131,072 combined. Each compiler call runs in a worker with bounded memory and a five-second timeout. Compilation success cannot establish runtime behavior.

دليل التثبيت بالعربي متاح في [مهارات TOHI#](https://tohi-82x.pages.dev/ar/ai/). اختَر مساعدك وشغّل الأمر في مجلد مشروعك. خادم MCP للفحص فقط، ولا يشغّل النص المرسل إليه.
