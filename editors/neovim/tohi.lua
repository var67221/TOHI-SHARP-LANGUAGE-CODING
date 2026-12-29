-- Neovim 0.11+; put on your config path and load once.
vim.filetype.add({extension = {tohi = "tohi"}})
vim.lsp.config("tohi", {
  cmd = {"tohi-lsp"},
  filetypes = {"tohi"},
  root_markers = {".git", "package.json"},
  workspace_required = false,
})
vim.lsp.enable("tohi")
