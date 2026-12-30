const {contextBridge,ipcRenderer}=require('electron')
if(process.isMainFrame)contextBridge.exposeInMainWorld('xs',{call:(op,data)=>ipcRenderer.invoke('xs',op,data)})
