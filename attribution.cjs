const exec=require('node:util').promisify(require('node:child_process').execFile)
const services=[
 ['ChatGPT',['chatgpt.com','chat.openai.com','oaiusercontent.com','oaistatic.com']],
 ['OpenAI',['openai.com']],['Cursor',['cursor.sh','cursor.com']],
 ['Google AI',['daily-cloudcode-pa.googleapis.com','aicode.googleapis.com','gemini.google.com','generativelanguage.googleapis.com']],
 ['Grok',['grok.com','x.ai']]
]
function ports(text){
 const map=new Map(),guards=new Set()
 let pid,name
 for(const line of text.split('\n')){
  if(line.startsWith('p'))pid=line.slice(1)
  if(line.startsWith('c'))name=line.slice(1)
  if(/^n127\.0\.0\.1:27895$/.test(line)&&/^python/i.test(name))guards.add(pid)
  const match=line.match(/^n127\.0\.0\.1:(\d+)->127\.0\.0\.1:/)
  if(match)map.set(match[1],{pid,name})
 }
 for(const owner of map.values())owner.guard=guards.has(owner.pid)
 return map
}
function local(m){return m.sourceIP==='127.0.0.1'&&m.network==='tcp'}
function identify(m,map){
 const owner=local(m)&&map.get(String(m.sourcePort))
 const name=m.process||''
 if(!owner?.guard&&!/^(ClaudeTunnelGuard|mihomo|verge-mihomo|clash)$/i.test(name)){
  if(name||m.processPath)return name
  if(owner?.name)return owner.name
 }
 const host=(m.host||'').toLowerCase().replace(/\.$/,'')
 const service=services.find(([,domains])=>domains.some(d=>host===d||host.endsWith('.'+d)))
 return service?service[0]+'（域名推断）':name||owner?.name||''
}
let last=0,map=new Map()
async function attribute(rows){
 const pending=rows.filter(r=>r.metadata&&r.chains?.[0]!=='DIRECT'&&
  ((!r.metadata.process&&!r.metadata.processPath)||/^(python[\d.]*|ClaudeTunnelGuard|mihomo|verge-mihomo|clash)$/i.test(r.metadata.process)))
 if(process.platform==='darwin'&&Date.now()-last>4000&&pending.some(r=>local(r.metadata))){
  try{
   const {stdout}=await exec('/usr/sbin/lsof',['-nP','+c','0','-iTCP@127.0.0.1','-Fpcn'],{timeout:1200})
   map=ports(stdout)
  }catch{map=new Map()}
  last=Date.now()
 }
 for(const {metadata:m} of pending){
  const label=identify(m,map)
  if(label&&label!==m.process){m.process=label;m.processPath=''}
 }
}
function migrate(db){
 if(db.prepare('PRAGMA user_version').get().user_version>=1)return
 db.exec('BEGIN IMMEDIATE')
 try{
  const merge=db.prepare(`INSERT INTO usage SELECT day,h,?,host,up,down FROM usage
   WHERE app='未知应用' AND host=?
   ON CONFLICT(day,h,app,host) DO UPDATE SET up=up+excluded.up,down=down+excluded.down`)
  const remove=db.prepare("DELETE FROM usage WHERE app='未知应用' AND host=?")
  for(const {host} of db.prepare("SELECT DISTINCT host FROM usage WHERE app='未知应用'").all()){
   const label=identify({host})
   if(!label)continue
   merge.run(label,host)
   remove.run(host)
  }
  db.exec('PRAGMA user_version=1; COMMIT')
 }catch(error){
  db.exec('ROLLBACK')
  throw error
 }
}
module.exports={attribute,identify,ports,migrate}
