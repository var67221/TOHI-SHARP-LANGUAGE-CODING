# Tree-sitter for TOHI#

An incremental **lexical** grammar for editor tokenization. It recognizes strings, comments, function declarations, imports, Arabic and Iraqi keywords, digits, operators and punctuation. It intentionally accepts incomplete statements while typing. Use `tohi check` or the LSP for actual parsing and compiler diagnostics.

Regenerate from this folder with Tree-sitter CLI 0.25.10.

```sh
tree-sitter generate --abi 14
tree-sitter parse -q ../../examples/*.tohi ../../examples/observatory/*.tohi
tree-sitter query queries/highlights.scm ../../examples/library.tohi
```

Keep the query in sync with the Zed extension and pin its grammar revision to a commit containing the generated C parser. Generated Tree-sitter headers carry the upstream MIT license in src/tree_sitter/LICENSE.
