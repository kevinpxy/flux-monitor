const {app,BrowserWindow,ipcMain}=require('electron')
const {DatabaseSync}=require('node:sqlite')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const config=path.join(app.getPath('appData'),'io.github.clash-verge-rev.clash-verge-rev','clash-verge.yaml')
function request(route,mode){
 const cfg=fs.existsSync(config)?fs.readFileSync(config,'utf8'):''
 const field=k=>(cfg.match(new RegExp('^'+k+': *([^\\r\\n]*)','m'))?.[1]||'').trim().replace(/^['"]|['"]$/g,'')
 const service=process.platform==='darwin'&&'/var/run/clash-verge-service/users/'+process.getuid()+'/verge-mihomo.sock'
 const socketPath=process.env.FLUX_SOCKET||(service&&fs.existsSync(service)?service:field(process.platform==='win32'?'external-controller-pipe':'external-controller-unix'))
 const addr=process.env.FLUX_CONTROLLER||field('external-controller')
 const secret=process.env.FLUX_SECRET||(process.env.FLUX_CONTROLLER||process.env.FLUX_SOCKET||socketPath===service?'':field('secret'))
 let endpoint
 if(!process.env.FLUX_CONTROLLER && socketPath && (process.platform==='win32' ? socketPath.startsWith('\\\\.\\pipe\\') : fs.existsSync(socketPath))) endpoint={socketPath}
 else if(/^127\.0\.0\.1:\d+$/.test(addr)) endpoint={host:'127.0.0.1',port:Number(addr.split(':')[1])}
 else throw Error('未找到 Clash 控制接口')
 return new Promise((resolve,reject)=>{
 const req=http.request({...endpoint,path:route,method:mode?'PATCH':'GET',headers:{'Content-Type':'application/json',...(secret?{Authorization:'Bearer '+secret}:{})}},res=>{
 let raw=''
 res.setEncoding('utf8')
 res.on('error',reject)
 res.on('data',x=>raw+=x)
 res.on('end',()=>{
 if(res.statusCode>=300)return reject(Error('Clash HTTP '+res.statusCode))
 try{resolve(raw?JSON.parse(raw):{})}catch{reject(Error('控制接口响应异常'))}
 })
 })
 req.setTimeout(2500,()=>req.destroy(Error('请求超时')))
 req.on('error',reject)
 req.end(mode?JSON.stringify({mode}):undefined)
 })
}
function localDay(t){return [t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-')}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 app.dock?.setIcon(path.join(__dirname,'Flux.png'))
 const folders=['/Applications',path.join(app.getPath('home'),'Applications'),'/System/Applications','/System/Applications/Utilities','/System/Library/CoreServices']
 ipcMain.handle('app-icon',async(_,name)=>{
 if(typeof name!=='string'||!name||name.includes('/')||name.includes('\0'))return null
 const key=name.replace(/（域名推断）$/,'').replace(/^agy\.\d+\.old$/,'agy')
 const bundleName=key==='agy'?'Antigravity':key==='EgoUpdater'?'ego lite':key
 if(process.platform==='darwin'){
  const img=await macIcon(bundleName)
  if(img)return img
 }
 const file=new Map([['ChatGPT','openai.png'],['OpenAI','openai.png'],['Cursor','cursor.png'],
  ['Grok','grok.png'],['Google AI','gemini-color.png'],['agy','antigravity-color.png'],['rustup','rust.svg']]).get(key)
 if(!file)return null
 const raw=await fs.promises.readFile(path.join(__dirname,'icons',file))
 const type=file.endsWith('.svg')?'svg+xml':'png'
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" rx="28" fill="white"/><image x="14" y="14" width="100" height="100" href="data:image/${type};base64,${raw.toString('base64')}"/></svg>`
 return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
 })
 async function macIcon(name){
 let dir=folders.find(folder=>fs.existsSync(path.join(folder,name+'.app')))
 if(!dir&&name==='Google Chrome for Testing'){
  const root=path.join(app.getPath('home'),'Library/Caches/ms-playwright')
  const builds=await fs.promises.readdir(root).catch(()=>[])
  dir=builds.filter(x=>/^chromium-\d+$/.test(x)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
   .map(x=>path.join(root,x,'chrome-mac-'+process.arch)).find(x=>fs.existsSync(path.join(x,name+'.app')))
 }
 if(!dir&&name!=='helpd')return null
 const bundle=dir&&path.join(dir,name+'.app','Contents')
 const {promisify}=require('node:util')
 const exec=promisify(require('node:child_process').execFile)
 try{
 let icon='/System/Library/CoreServices/CoreTypes.bundle/Contents/Resources/HelpIcon.icns'
 if(bundle){
 const {stdout}=await exec('/usr/bin/plutil',['-extract','CFBundleIconFile','raw','-o','-',path.join(bundle,'Info.plist')])
 const file=path.basename(stdout.trim())
 if(!file)return null
 icon=path.join(bundle,'Resources',file.endsWith('.icns')?file:file+'.icns')
 }
 const raw=await fs.promises.readFile(icon)
 // ICNS stores multiple representations. Pick the embedded PNG nearest 128px.
 let best=null,gap=Infinity
 for(let pos=8;pos+8<=raw.length;){
 const len=raw.readUInt32BE(pos+4)
 if(len<8||pos+len>raw.length)break
 const block=raw.subarray(pos+8,pos+len)
 if(block.length>24&&block.readUInt32BE(0)===0x89504e47){
 const distance=Math.abs(block.readUInt32BE(16)-128)
 if(distance<gap){gap=distance;best=block}
 }
 pos+=len
 }
 return best?'data:image/png;base64,'+best.toString('base64'):null
 }catch{return null}
 }
 const win=new BrowserWindow({width:1360,height:940,icon:path.join(__dirname,"Flux.png"),autoHideMenuBar:true,minWidth:850,minHeight:600,backgroundColor:'#faf9f5',webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 app.on('second-instance',()=>{win.restore();win.focus()})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 app.setName('Flux')
 const db=new DatabaseSync(path.join(app.getPath('userData'),'usage.sqlite'))
 db.exec('CREATE TABLE IF NOT EXISTS usage(day TEXT,h INTEGER,app TEXT,host TEXT,up INTEGER,down INTEGER,PRIMARY KEY(day,h,app,host))')
 const {attribute,migrate}=require('./attribution.cjs')
 migrate(db)
 const add=db.prepare('INSERT INTO usage VALUES(?,?,?,?,?,?) ON CONFLICT DO UPDATE SET up=up+excluded.up,down=down+excluded.down')
 const rust=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname,'flux_meter.wasm')))).exports
 let on=true,previous=0,mode=null,warning='',epoch=0
 function sample(rows){
 const bytes=Buffer.from(JSON.stringify(rows))
 const ptr=rust.input(bytes.length)
 new Uint8Array(rust.memory.buffer,ptr,bytes.length).set(bytes)
 const size=rust.sample()
 return JSON.parse(Buffer.from(rust.memory.buffer,rust.output(),size).toString())
 }
 ipcMain.on('capture',(_,value)=>{on=!!value;epoch++;previous=0})
 ipcMain.on('mode',async(_,value)=>{
 if(!['rule','direct','global'].includes(value))return
 try{await request('/configs',value);mode=null}catch{warning='模式切换失败'}
 })
 async function tick(){
 let status='采集已暂停',rates=Object.create(null),connected=false
 const generation=epoch
 try{
 if(on){
 const [info,snapshot]=await Promise.all([request('/configs'),request('/connections')])
 if(generation!==epoch)return
 mode=info.mode
 if(snapshot.connections!=null&&!Array.isArray(snapshot.connections))throw Error('连接列表异常')
 const now=new Date(),seconds=(now.getTime()-previous)/1000
 if(!previous||seconds>10)sample(null)
 await attribute(snapshot.connections||[])
 if(generation!==epoch)return
 const entries=sample(snapshot.connections||[])
 if(generation!==epoch)return
 previous=now.getTime()
 db.exec('BEGIN')
 try{
 for(const [name,host,up,down] of entries){
 add.run(localDay(now),now.getHours(),name,host,up,down)
 rates[name]=(rates[name]||0)+(up+down)/Math.max(seconds,0.1)
 }
 db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
 connected=true;status=warning||'已连接 · 每秒采集';warning=''
 }
 }catch(e){previous=0;mode=null;status=(e.code||e.message)+' · 自动重连中'}
 finally{
 if(!win.isDestroyed()){
 const first=new Date();first.setDate(first.getDate()-13)
 const days={}
 for(const row of db.prepare('SELECT * FROM usage WHERE day>=?').all(localDay(first)))(days[row.day]??=[]).push(row)
 win.webContents.send('usage',{days,rates,status,mode,connected})
 setTimeout(tick,on&&!connected?3000:1000)
 }
 }
 }
 win.webContents.once('did-finish-load',tick)
 win.on('closed',()=>{app.quit()})
 win.loadFile('index.html')
})
