# TOHI native output. r12 = 64 KiB stack buffer, r13 = bytes used.
# Internal calls may clobber volatile registers. No libc or loader.
.intel_syntax noprefix
.text
.global append, flush, number, failure
append:
  mov r8, rsi
  mov r9, rdx
again:
  mov ecx,65536
  sub rcx,r13
  jnz room
  call flush
  jmp again
room:
  cmp rcx,r9
  cmova rcx,r9
  mov rsi,r8
  lea rdi,[r12+r13]
  add r13,rcx
  sub r9,rcx
  add r8,rcx
  rep movsb
  test r9,r9
  jnz again
  ret
flush:
  mov rsi,r12
  mov rdx,r13
  xor r13d,r13d
write_more:
  test rdx,rdx
  jz done
  mov eax,1
  mov edi,1
  syscall
  cmp rax,-4
  je write_more
  test rax,rax
  jle failure
  add rsi,rax
  sub rdx,rax
  jmp write_more
done:
  ret
failure:
  mov edi,2
  mov eax,60
  syscall
  ud2
number:
  # Finite binary64, absolute value below 2^63, six fractional places.
  sub rsp,48
  movq r10,xmm0
  mov rax,r10
  btr rax,63
  movq xmm0,rax
  cvttsd2si r8,xmm0
  test r8,r8
  js failure
  cvtsi2sd xmm1,r8
  subsd xmm0,xmm1
  mov ecx,1000000
  cvtsi2sd xmm1,ecx
  mulsd xmm0,xmm1
  cvtsd2si rax,xmm0
  cmp eax,ecx
  jne fraction
  inc r8
  xor eax,eax
fraction:
  lea rsi,[rsp+48]
  mov ecx,10
  test eax,eax
  jz whole
  mov edi,6
trim:
  xor edx,edx
  div ecx
  test edx,edx
  jnz digit
  dec edi
  jmp trim
decimal:
  xor edx,edx
  div ecx
digit:
  add dl,48
  dec rsi
  mov [rsi],dl
  dec edi
  jnz decimal
  dec rsi
  mov byte ptr [rsi],46
whole:
  mov rax,r8
  test rax,rax
  jnz integer
  lea rdx,[rsp+48]
  cmp rsi,rdx
  jne integer
  xor r10d,r10d
integer:
  xor edx,edx
  div rcx
  add dl,48
  dec rsi
  mov [rsi],dl
  test rax,rax
  jnz integer
  test r10,r10
  jns positive
  dec rsi
  mov byte ptr [rsi],45
positive:
  lea rdx,[rsp+48]
  sub rdx,rsi
  call append
  add rsp,48
  ret
