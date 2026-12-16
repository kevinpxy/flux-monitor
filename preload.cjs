const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('flux',{
 icon:name=>ipcRenderer.invoke('app-icon',name),
 subscribe:fn=>{const receive=(_,data)=>fn(data);ipcRenderer.on('usage',receive);return()=>ipcRenderer.removeListener('usage',receive)},
 capture:value=>ipcRenderer.send('capture',value),
 mode:value=>ipcRenderer.send('mode',value)
})
