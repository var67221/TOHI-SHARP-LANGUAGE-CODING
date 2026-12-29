if exists('b:did_ftplugin') | finish | endif
let b:did_ftplugin = 1
setlocal shiftwidth=2 softtabstop=2 expandtab commentstring=#\ %s
command! -buffer TohiCheck execute '!tohi check ' . shellescape(expand('%:p'), 1)
command! -buffer TohiRun execute '!tohi run ' . shellescape(expand('%:p'), 1)
command! -buffer TohiBuild execute '!tohi build ' . shellescape(expand('%:p'), 1)
let b:undo_ftplugin='setlocal shiftwidth< softtabstop< expandtab< commentstring< | delcommand TohiCheck | delcommand TohiRun | delcommand TohiBuild'
