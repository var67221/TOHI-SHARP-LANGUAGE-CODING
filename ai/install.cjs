const fs=require('node:fs')
const path=require('node:path')
const root=path.join(__dirname,'skills')
const names=['tohi-programming','tohi-creative','tohi-native']
const targets={
  codex:'.agents/skills',claude:'.claude/skills',copilot:'.github/skills',
  cursor:'.cursor/skills',gemini:'.gemini/skills',opencode:'.opencode/skills'
}
function assets(name){
  const paths=[]
  function walk(dir){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      const p=path.join(dir,entry.name)
      if(entry.isDirectory())walk(p)
      else if(entry.isFile())paths.push(path.relative(root,p))
    }
  }
  walk(path.join(root,name))
  return paths.sort()
}
function install(target,choice,dryRun=false,base=process.cwd()){
  if(!Object.hasOwn(targets,target))throw Error('Choose '+Object.keys(targets).join(', '))
  if(choice&&!names.includes(choice))throw Error('Unknown skill '+choice)
  const files=(choice?[choice]:names).flatMap(assets)
  const plan=[]
  // Inspect all destinations before making a change, including symlink ancestors.
  for(const rel of files){
    const file=path.join(targets[target],rel)
    const parts=file.split(path.sep)
    let dest=base
    for(let i=0;i<parts.length;i++){
      dest=path.join(dest,parts[i])
      const info=fs.lstatSync(dest,{throwIfNoEntry:false})
      if(!info)continue
      if(info.isSymbolicLink()||(i<parts.length-1?!info.isDirectory():!info.isFile()))
        throw Error('Unsafe skill destination '+file)
    }
    const data=fs.readFileSync(path.join(root,rel))
    if(fs.existsSync(dest)){
      if(!fs.readFileSync(dest).equals(data))throw Error('Different file exists, kept intact: '+file)
      continue
    }
    plan.push({dest,file,data})
  }
  if(!dryRun){
    for(const {dest,data} of plan){
      fs.mkdirSync(path.dirname(dest),{recursive:true})
      fs.writeFileSync(dest,data,{flag:'wx'})
    }
  }
  return plan.map(x=>x.file)
}
function skills(args){
  const dry=args.includes('--dry-run')
  const [action='list',target,choice,...extra]=args.filter(x=>x!=='--dry-run')
  if(action==='list'){
    console.log(names.join('\n')+'\n\n'+Object.entries(targets).map(([k,v])=>k+'  '+v).join('\n'))
    console.log('\ntohi skills install <client> [skill-name] [--dry-run]')
    return
  }
  if(action!=='install'||extra.length)throw Error('tohi skills install <client> [skill-name] [--dry-run]')
  const plan=install(target,choice,dry)
  console.log(plan.join('\n')+'\n'+plan.length+(dry?' files planned':' files installed'))
}
module.exports={skills,install,targets,names,assets}
