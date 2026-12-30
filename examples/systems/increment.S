.text
.globl increment
increment:
    leal 1(%rdi), %eax
    ret
.section .note.GNU-stack,"",@progbits
