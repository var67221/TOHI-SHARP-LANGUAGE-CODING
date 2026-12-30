// Tokenize using the same Oniguruma engine as VS Code. Also exercise the
// serialized XML plist used by TextMate bundle consumers after packaging.
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const tm=require('vscode-textmate')
const onig=require('vscode-oniguruma')
async function test(){
  await onig.loadWASM(fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')))
  const xml=execFileSync('unzip',['-p',join(__dirname,'../../../dist/tohi-textmate.zip'),'TOHI.tmbundle/Syntaxes/TOHI.tmLanguage'],{encoding:'utf8'})
  const json=fs.readFileSync(join(__dirname,'../syntaxes/tohi.tmLanguage.json'),'utf8')
  for(const [body,file] of [[json,'tohi.json'],[xml,'TOHI.tmLanguage']]){
    const registry=new tm.Registry({onigLib:Promise.resolve(onig),loadGrammar:async()=>tm.parseRawGrammar(body,file)})
    const grammar=await registry.loadGrammar('source.tohi')
    for(const [source,target,scope] of [
      ['USE "geometry"','USE','keyword.control'],
      ['سوي ضعف(ن) = ن × ٢','ضعف','entity.name.function'],
      ['دالة مرحبا(اسم)','مرحبا','entity.name.function'],
      ['گول "خلي"','گول','keyword.control'],
      ['گول "خلي"','خلي','string.quoted'],
      ['احچي ٢٫٣','٢٫٣','constant.numeric'],
      ['ASSERT GLENGTH("بِ") == 1','GLENGTH','support.function'],
      ['نهاية','نهاية','keyword.control'],
      ['خلي بسمة = ١','بسمة',null],
      ['# NOTE گول ١','گول','comment.line'],
      ['تأكد رقم ?? ٠','??','keyword.operator']
    ]){
      const pos=source.indexOf(target)
      const token=grammar.tokenizeLine(source,tm.INITIAL).tokens.find(t=>t.startIndex<=pos&&t.endIndex>pos)
      assert.ok(token,source)
      if(scope)assert.ok(token.scopes.includes(scope+'.tohi'),file+' '+target+' '+token.scopes)
      else assert.deepEqual(token.scopes,['source.tohi'])
    }
    registry.dispose()
  }
  console.log('TOHI# VS Code JSON and TextMate XML highlighting passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
