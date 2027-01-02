# Multiboot v1, flat protected-mode entry at physical 0x100100.
# Four near jumps are linked to TOHI# functions by kernel.cjs.
.global _start
.code32
_start:
 jmp boot
.org 8
single: .byte 0xe9
 .long 0
init: .byte 0xe9
 .long 0
cell: .byte 0xe9
 .long 0
step: .byte 0xe9
 .long 0
mode: .byte 0
boot:
 cli
 cld
 mov $0x200000,%esp
.if LONG
 # Require long mode and NX. One 4 KiB leaf table maps the first 2 MiB.
 mov $0x80000000,%eax
 cpuid
 cmp $0x80000001,%eax
 jb unavailable
 mov $0x80000001,%eax
 cpuid
 and $0x20100000,%edx
 cmp $0x20100000,%edx
 je supported
unavailable:
 mov $33,%al
 out %al,$0xe9
 hlt
 jmp unavailable
supported:
 mov $0x1e0000,%edi
 xor %eax,%eax
 mov $5120,%ecx
 rep stosl
 movl $0x1e1003,0x1e0000
 movl $0x1e2003,0x1e1000
 movl $0x1e3003,0x1e2000
 # Code is read-only. Stack and VGA are writable and non-executable.
 # Page zero, unused RAM, page tables and the stack guard are absent.
 mov $0x100001,%eax
 mov $0x1e3800,%edi
 mov $128,%ecx
1: stosl
 add $4,%edi
 add $4096,%eax
 loop 1b
 movl $0x1e4003,0x1e3f20
 movl $0x80000000,0x1e3f24
 movl $0xb8003,0x1e35c0
 movl $0x80000000,0x1e35c4
 mov $0x1f0003,%eax
 mov $0x1e3f80,%edi
 mov $16,%ecx
2: stosl
 movl $0x80000000,(%edi)
 add $4,%edi
 add $4096,%eax
 loop 2b
 lgdt gdtr
 mov %cr4,%eax
 or $0x20,%eax
 mov %eax,%cr4
 mov $0x1e0000,%eax
 mov %eax,%cr3
 mov $0xc0000080,%ecx
 rdmsr
 or $0x900,%eax
 wrmsr
 mov %cr0,%eax
 or $0x80010000,%eax
 mov %eax,%cr0
 ljmp $8,$long_entry
.balign 8
gdt:
 .quad 0,0x00af9b000000ffff,0x00cf93000000ffff
gdtr:
 .word 23
 .long gdt
.code64
long_entry:
 mov $16,%eax
 mov %ax,%ds
 mov %ax,%es
 mov %ax,%ss
 mov $0x200000,%esp
.else
 mov $0x1e4000,%edi
 xor %eax,%eax
 mov $1024,%ecx
 rep stosl
.endif
 # COM1, 115200 baud, 8N1. No interrupts or external runtime.
 mov $0x3f9,%dx
 xor %al,%al
 out %al,%dx
 mov $0x3fb,%dx
 mov $0x80,%al
 out %al,%dx
 mov $0x3f8,%dx
 mov $1,%al
 out %al,%dx
 inc %edx
 xor %al,%al
 out %al,%dx
 mov $0x3fb,%dx
 mov $3,%al
 out %al,%dx
 # Internal ABI preserves EBX, ESI, EDI and EDX between function calls.
 cmpb $0,0x100100+(mode-_start)
 jne screen
 call single
 out %al,$0xe9
 call transmit
 mov $0x0f,%ah
 mov %ax,0xb8000
 jmp halt
screen:
 cmpb $2,0x100100+(mode-_start)
 jne draw
 call init
 mov %eax,%edx
draw:
 mov $0xb8000,%edi
 xor %esi,%esi
row:
 xor %ebx,%ebx
column:
 .byte 0x53,0x56
 cmpb $2,0x100100+(mode-_start)
 jne static_cell
 .byte 0x52
 call cell
 .byte 0x59
 jmp painted
static_cell:
 call cell
painted:
 .byte 0x59,0x59
 stosw
 out %al,$0xe9
 call transmit
 inc %ebx
 cmp $80,%ebx
 jl column
 mov $10,%al
 out %al,$0xe9
 call transmit
 inc %esi
 cmp $25,%esi
 jl row
 cmpb $2,0x100100+(mode-_start)
 jne halt
 # Read PS/2 set 1 make codes. Ignore breaks, prefixes and mouse bytes.
poll:
 pause
 in $0x64,%al
 test $1,%al
 jz serial_input
 mov %al,%ah
 in $0x60,%al
 test $0x20,%ah
 jnz poll
 test $0x80,%al
 jnz poll
submit:
 movzbl %al,%eax
 .byte 0x52,0x50
 call step
 .byte 0x59,0x59
 mov %eax,%edx
 jmp draw
halt:
 hlt
 jmp halt

# Poll serial input only in interactive mode. Translate to set 1 make codes.
serial_input:
 .byte 0x52
 mov $0x3fd,%dx
 in %dx,%al
 test $1,%al
 jz serial_empty
 cmp $0xff,%al
 je serial_empty
 mov $0x3f8,%dx
 in %dx,%al
 .byte 0x5a
 cmp $32,%al
 je serial_space
 cmp $13,%al
 je serial_enter
 cmp $10,%al
 je serial_enter
 or $32,%al
 cmp $98,%al
 je serial_batch
 cmp $114,%al
 jne poll
 mov $19,%al
 jmp submit
serial_batch:
 mov $48,%al
 jmp submit
serial_space:
 mov $57,%al
 jmp submit
serial_enter:
 mov $28,%al
 jmp submit
serial_empty:
 .byte 0x5a
 jmp poll

# Preserve accumulator and state. Bound the wait for absent or busy UARTs.
transmit:
 .byte 0x50,0x52
 mov %al,%ah
 mov $0x3fd,%dx
 mov $4096,%ecx
wait_tx:
 in %dx,%al
 test $0x20,%al
 jnz send
 loop wait_tx
 jmp sent
send:
 mov $0x3f8,%dx
 mov %ah,%al
 out %al,%dx
sent:
 .byte 0x5a,0x58
 ret
