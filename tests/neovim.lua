-- nvim --headless -u NONE -l tests/neovim.lua
vim.opt.runtimepath:prepend(vim.fn.getcwd() .. '/editors/vim')
vim.cmd('filetype plugin on')
vim.cmd('syntax on')
dofile('editors/neovim/tohi.lua')
vim.cmd.edit('examples/library.tohi')
assert(vim.bo.filetype=='tohi')
assert(vim.fn.exists(':TohiTest')==2)
assert(vim.wait(8000,function()
  local c=vim.lsp.get_clients({bufnr=0,name='tohi'})[1]
  return c and c.initialized
end,50),'tohi-lsp did not start')
local client=vim.lsp.get_clients({bufnr=0,name='tohi'})[1]
local data={textDocument=vim.lsp.util.make_text_document_params(),position={line=2,character=6}}
local response=client:request_sync('textDocument/definition',data,5000,0)
assert(response.result.uri:match('arabic%.tohi$'),vim.inspect(response))
vim.api.nvim_buf_set_lines(0,-1,-1,false,{'كرر ٣ مرات'})
assert(vim.wait(5000,function()return #vim.diagnostic.get(0)>0 end,50))
client:stop(true)
print('Neovim TOHI# detection, plugin, definition and diagnostics passed')
