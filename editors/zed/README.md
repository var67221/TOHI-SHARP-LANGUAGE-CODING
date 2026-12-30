# TOHI# for Zed

Development extension, distributed as source under MIT. Install the TOHI# CLI so `tohi-lsp` is on PATH. Use a current Zed release, Git and Rust via rustup with the wasm32-wasip2 target.

1. Extract this folder. Open Zed's Extensions page, select **Install Dev Extension** and choose the folder containing extension.toml.
2. Allow Zed to build the extension. The initial build needs network access for Rust crates, a WASI compiler and the pinned grammar revision.
3. Open a trusted project and a UTF-8 .tohi file. Select **TOHI#** in the language picker if necessary. Reopen Zed after changing PATH.

The incremental Tree-sitter grammar colors tokens. The bundled Rust adapter starts the separately installed TOHI# language server for diagnostics, completion, document formatting and navigation. Only run trusted files with the CLI. This package is not a Zed registry listing.

ثبّت أداة TOHI# وأضف tohi-lsp للمسار. فك الضغط، ومن إضافات Zed اختر Install Dev Extension وحدد مجلد extension.toml. يتطلب البناء الأول Rust والاتصال بالشبكة.
