import Cloud from './node_modules/lucide-react/dist/esm/icons/cloud.mjs'
import Download from './node_modules/lucide-react/dist/esm/icons/download.mjs'
import Terminal from './node_modules/lucide-react/dist/esm/icons/terminal.mjs'
import Shield from './node_modules/lucide-react/dist/esm/icons/shield.mjs'
import Settings from './node_modules/lucide-react/dist/esm/icons/settings.mjs'
import User from './node_modules/lucide-react/dist/esm/icons/user.mjs'
import CircleHelp from './node_modules/lucide-react/dist/esm/icons/circle-question-mark.mjs'

import {useEffect,useState} from 'react'
const labels=new Map(Object.entries({
 nsurlsessiond:'系统网络传输',systemmigrationd:'系统迁移','Software Update':'软件更新',
 'Google Chrome for Testing':'Chrome 测试版','Google Chrome':'Chrome',
 'com.apple.iCloudHelper':'iCloud 助手','com.apple.Safari.SafeBrowsing.Service':'Safari 安全浏览',
 appleaccountd:'Apple 账户',AppleIDSettings:'Apple ID 设置',apsd:'Apple 推送',
 cloudd:'iCloud 同步',dataaccessd:'账户同步',familycircled:'家庭共享',FamilySettings:'家庭设置',
 fmfd:'查找服务',locationd:'定位服务',mobileassetd:'系统资源下载',iCloudNotificationAgent:'iCloud 通知',
 AMPLibraryAgent:'媒体资料库',syspolicyd:'系统安全策略','git-remote-http':'Git HTTP',node:'Node.js',ssh:'SSH',studentd:'教育服务'
}))
export const label=name=>labels.get(name)||(/^agy\.\d+\.old$/.test(name)?'agy（旧版）':name.replace(/^com\.apple\./,''))
export function Name({a}){return <span className="processName" title={a.name}>{label(a.name)}</span>}
const cache=new Map()
export function Icon({a,size=36}){
 const n=a.name
 const [image,setImage]=useState(null)
 useEffect(()=>{
 let active=true
 if(!cache.has(n))cache.set(n,window.flux.icon(n).catch(()=>null))
 cache.get(n).then(src=>{if(active)setImage({n,src})})
 return ()=>{active=false}
 },[n])
 const src=(image?.n===n&&image.src)
 if(src)return <img className="icon" src={src} width={size} height={size} alt=""/>
 const [Glyph,color]=n==='未知应用'?[CircleHelp,'#858992']:/cloud/i.test(n)?[Cloud,'#4096e7']:/security|policy|safebrowsing/i.test(n)?[Shield,'#399575']:/session|asset|update/i.test(n)?[Download,'#327ebf']:/family|account|Settings/i.test(n)?[User,'#9062bf']:/^agy|^git|^ssh|^node/.test(n)?[Terminal,'#37475a']:[Settings,'#657489']
 return <span className="serviceIcon" style={{width:size,height:size,'--tile':color}}><Glyph size={size*.48}/></span>
}
