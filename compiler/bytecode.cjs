const OP = {
  NOP:0, CONST:1, POP:2, DUP:3,
  LOAD_L:4, STORE_L:5, LOAD_G:6, STORE_G:7, DEF_CONST:8, LOAD_CAPTURE:9, STORE_CAPTURE:18,
  ADD:10, SUB:11, MUL:12, DIV:13, MOD:14, NEG:15, NOT:16, POW:17,
  EQ:20, NEQ:21, LT:22, LTE:23, GT:24, GTE:25,
  JMP:30, JMP_F:31, JMP_T:32, JMP_PRESENT:33, POP_JMP_F:34, CHECK_STEP:35, DUP2:36,
  CALL:40, TAIL_CALL:41, RET:42, CALL_NATIVE:43,
  MAKE_ARR:50, MAKE_OBJ:51, GET_IDX:52, SET_IDX:53, GET_PROP:54, SET_PROP:55,
  MAKE_FN:56, TRY_BEGIN:60, TRY_END:61, THROW:62,
  ITER_INIT:70, ITER_NEXT:71,
  PRINT:80, SCREAM:81, SLEEP:82, ASK:83, CLEAR:84,
  /* Superinstructions fused by Optimizer */
  INC_L:90, INC_G:91, FOR_LT_JMP:92, LOAD_L_CONST_ADD:93, LOAD_L_CONST_MUL:94,
  HALT:99
};

const OP_NAME = Object.fromEntries(Object.entries(OP).map(([k,v])=>[v,k]));

function tohiError(code, msg, line, col, srcLine){
  const e = new Error(`ERROR ${code}: ${msg}${line?' (سطر '+line+(col?':'+col:'')+')':''}`);
  e.tohiCode = code;
  e.line = line||0;
  e.col = col||0;
  e.srcLine = srcLine||'';
  return e;
}

module.exports = { OP, OP_NAME, tohiError }
