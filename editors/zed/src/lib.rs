use zed_extension_api::{self as zed, LanguageServerId, Result, Worktree};

struct Tohi;

impl zed::Extension for Tohi {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        _: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        let command = worktree
            .which("tohi-lsp")
            .ok_or_else(|| "Install the TOHI# CLI and put tohi-lsp on PATH. See https://tohi-82x.pages.dev/downloads/".to_string())?;
        Ok(zed::Command {
            command,
            args: Vec::new(),
            env: worktree.shell_env(),
        })
    }
}

zed::register_extension!(Tohi);
