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

# Unary binary64 math, input and result in xmm0. The baseline stays SSE2.
# Inputs >= 2^52 have no fractional bits. The output formatter normalizes zero.
.global floor, ceil, round, sign, trunc
trunc:
  mov ecx,3
  jmp split_integer
floor:
  mov ecx,1
  jmp split_integer
ceil:
  mov ecx,2
  jmp split_integer
round:
  xor ecx,ecx
split_integer:
  movq rax,xmm0
  btr rax,63
  movq xmm1,rax
  ucomisd xmm1,[rip+two52]
  jp failure
  jae rounded
  cvttsd2si rax,xmm0
  cmp ecx,3
  je return_integer
  cvtsi2sd xmm1,rax
  subsd xmm0,xmm1
  cmp ecx,1
  je down
  cmp ecx,2
  je up
  # Half-way cases round toward +infinity, including -1.5 -> -1.
  ucomisd xmm0,[rip+half]
  jae increment
  ucomisd xmm0,[rip+negative_half]
  jb decrement
  jmp return_integer
down:
  pxor xmm2,xmm2
  ucomisd xmm0,xmm2
  jb decrement
  jmp return_integer
up:
  pxor xmm2,xmm2
  ucomisd xmm0,xmm2
  ja increment
  jmp return_integer
decrement:
  dec rax
  jmp return_integer
increment:
  inc rax
return_integer:
  cvtsi2sd xmm0,rax
rounded:
  ret
sign:
  pxor xmm1,xmm1
  ucomisd xmm0,xmm1
  jp failure
  je rounded
  movsd xmm0,[rip+one]
  ja rounded
  movsd xmm0,[rip+minus_one]
  ret
two52: .double 4503599627370496.0
half: .double 0.5
negative_half: .double -0.5
one: .double 1.0
minus_one: .double -1.0

# Native math helpers use the processor directly. Keep the x87 stack empty
# across calls, including the extra 1 pushed by FPTAN on success.
.global tan, atan, asin, acos, log, log2, log10, hypot
tan:
  sub rsp,8
  movsd [rsp],xmm0
  fld QWORD PTR [rsp]
  fptan
  fnstsw ax
  test ax,0x400
  jnz failure
  fstp st(0)
  jmp x87_result
atan:
  sub rsp,8
  movsd [rsp],xmm0
  fld QWORD PTR [rsp]
  fld1
  fpatan
  jmp x87_result
asin:
  xor ecx,ecx
  jmp inverse
acos:
  mov ecx,1
inverse:
  # atan2(x, sqrt((1-x)(1+x))) avoids loss of precision near +/-1.
  sub rsp,8
  movsd [rsp],xmm0
  fld QWORD PTR [rsp]
  movsd xmm1,[rip+one]
  movapd xmm2,xmm1
  subsd xmm1,xmm0
  addsd xmm2,xmm0
  mulsd xmm1,xmm2
  pxor xmm3,xmm3
  ucomisd xmm1,xmm3
  jb failure
  sqrtsd xmm1,xmm1
  movsd [rsp],xmm1
  fld QWORD PTR [rsp]
  test ecx,ecx
  je inverse_angle
  fxch st(1)
inverse_angle:
  fpatan
  jmp x87_result
log:
  fldln2
  jmp logarithm
log2:
  fld1
  jmp logarithm
log10:
  fldlg2
logarithm:
  pxor xmm1,xmm1
  ucomisd xmm0,xmm1
  jbe failure
  sub rsp,8
  movsd [rsp],xmm0
  fld QWORD PTR [rsp]
  fyl2x
x87_result:
  fstp QWORD PTR [rsp]
  movsd xmm0,[rsp]
  add rsp,8
  ret

# xmm0, xmm1 -> hypot(x,y). Scale by the larger magnitude first to keep
# the intermediate product in range even for tiny and very large numbers.
hypot:
  movq rax,xmm0
  movq rcx,xmm1
  btr rax,63
  btr rcx,63
  movq xmm0,rax
  movq xmm1,rcx
  ucomisd xmm0,xmm1
  jp failure
  jae sorted_pair
  movapd xmm2,xmm0
  movapd xmm0,xmm1
  movapd xmm1,xmm2
sorted_pair:
  pxor xmm2,xmm2
  ucomisd xmm0,xmm2
  je rounded
  divsd xmm1,xmm0
  mulsd xmm1,xmm1
  addsd xmm1,[rip+one]
  sqrtsd xmm1,xmm1
  mulsd xmm0,xmm1
  ret
