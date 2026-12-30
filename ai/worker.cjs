const {parentPort,workerData}=require('node:worker_threads')
const {runTool}=require('./tools.cjs')
try{
  const data=runTool(workerData.name,workerData.args)
  const text=JSON.stringify(data)
  if(text.length>200000)throw Error('Result is too large')
  parentPort.postMessage({content:[{type:'text',text}],structuredContent:data})
}catch(e){
  parentPort.postMessage({isError:true,content:[{type:'text',text:e.message.slice(0,1000)}]})
}
