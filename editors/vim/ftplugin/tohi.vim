if exists('b:did_ftplugin') | finish | endif
let b:did_ftplugin = 1
setlocal shiftwidth=2 softtabstop=2 expandtab commentstring=#\ %s
command! -buffer TohiCheck execute '!tohi check ' . shellescape(expand('%:p'), 1)
command! -buffer TohiCheckNative execute '!tohi check --native ' . shellescape(expand('%:p'), 1)
command! -buffer TohiRun execute '!tohi run ' . shellescape(expand('%:p'), 1)
command! -buffer TohiBuild execute '!tohi build ' . shellescape(expand('%:p'), 1)
command! -buffer TohiWeb execute '!tohi web ' . shellescape(expand('%:p'), 1)
command! -buffer TohiBundle execute '!tohi bundle ' . shellescape(expand('%:p'), 1)
command! -buffer TohiTest execute '!tohi test ' . shellescape(expand('%:p:h'), 1)
command! -buffer TohiAsm execute '!tohi asm ' . shellescape(expand('%:p'), 1)
let b:undo_ftplugin='setlocal shiftwidth< softtabstop< expandtab< commentstring< | delcommand TohiCheck | delcommand TohiCheckNative | delcommand TohiRun | delcommand TohiBuild | delcommand TohiWeb | delcommand TohiBundle | delcommand TohiTest | delcommand TohiAsm'
