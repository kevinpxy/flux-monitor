import Moon from './node_modules/lucide-react/dist/esm/icons/moon.mjs'
import Sun from './node_modules/lucide-react/dist/esm/icons/sun.mjs'
import {useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {create} from 'zustand'
import {motion,MotionConfig} from 'motion/react'
import ChevronLeft from './node_modules/lucide-react/dist/esm/icons/chevron-left.mjs'
import ChevronRight from './node_modules/lucide-react/dist/esm/icons/chevron-right.mjs'
import ChevronDown from './node_modules/lucide-react/dist/esm/icons/chevron-down.mjs'
import ArrowDownLeft from './node_modules/lucide-react/dist/esm/icons/arrow-down-left.mjs'
import ArrowUpRight from './node_modules/lucide-react/dist/esm/icons/arrow-up-right.mjs'
import ArrowDown from './node_modules/lucide-react/dist/esm/icons/arrow-down.mjs'
import CalendarDays from './node_modules/lucide-react/dist/esm/icons/calendar-days.mjs'
import Activity from './node_modules/lucide-react/dist/esm/icons/activity.mjs'
import GripVertical from './node_modules/lucide-react/dist/esm/icons/grip-vertical.mjs'
import Check from './node_modules/lucide-react/dist/esm/icons/check.mjs'
import Radio from './node_modules/lucide-react/dist/esm/icons/radio.mjs'
import Clock3 from './node_modules/lucide-react/dist/esm/icons/clock-3.mjs'
import Search from './node_modules/lucide-react/dist/esm/icons/search.mjs'
import X from './node_modules/lucide-react/dist/esm/icons/x.mjs'
import Globe2 from './node_modules/lucide-react/dist/esm/icons/earth.mjs'
import Layers3 from './node_modules/lucide-react/dist/esm/icons/layers.mjs'
import LayoutDashboard from './node_modules/lucide-react/dist/esm/icons/layout-dashboard.mjs'
import History from './node_modules/lucide-react/dist/esm/icons/rotate-ccw-clock.mjs'

import ArrowRight from './node_modules/lucide-react/dist/esm/icons/arrow-right.mjs'
import TrendingUp from './node_modules/lucide-react/dist/esm/icons/trending-up.mjs'
import {DndContext,closestCenter} from '@dnd-kit/core'
import {SortableContext,useSortable,arrayMove,rectSwappingStrategy} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import * as Popover from '@radix-ui/react-popover'

import {Switch} from './Switch'
import {Name,Icon,label} from './identity'
import {seq,sum,amount,speed,date,dayName,span,pad,daily,targets,key,stamp} from './data'

const keys=['A','B','C'],names=['流量总览','应用分析','历史用量']
const useStore=create(()=>({v:'A',d:0,app:null,h:null,sort:'n',query:'',data:{days:{},rates:{},status:"连接中"},on:true,dark:false,order:['wide','narrow']}))
const set=patch=>useStore.setState(patch)
const day=d=>{
 const {h,sort}=useStore.getState()
 set({d,h:!d&&h>new Date().getHours()?null:h,sort:d&&sort==='current'?'n':sort})
}
function changeView(v,patch={}){
 const current=useStore.getState()
 set({v,query:current.v===v?current.query:'',...patch})
 if(v!==current.v)window.scrollTo(0,0)
}
function select(a,h=null){
 changeView('B',{app:a.i,h})
 if(matchMedia('(max-width:820px)').matches)requestAnimationFrame(()=>document.querySelector('.focus')?.scrollIntoView({behavior:'smooth'}))
}
const total=rows=>sum(rows.map(a=>a.n))
const pct=(v,all)=>(100*v/all).toFixed(1)+'%'
const sorted=(rows,sort,q='')=>rows.filter(a=>(a.name+' '+label(a.name)).toLowerCase().includes(q.toLowerCase().trim())).sort((a,b)=>b[sort]-a[sort]||b.n-a.n)
function Mark(){return <div className="mark"><svg viewBox="0 0 36 36" width="34" height="34" fill="none"><path d="M1 23 11 6q1-2 3-2h8L10 25q-2 4-6 2z" fill="currentColor"/><path d="M11 30 24 8q2-4 6-2l4 3-11 19q-1 2-4 2z" fill="currentColor" opacity=".74"/><path d="m25 30 6-10 4 7q1 3-2 3z" fill="currentColor"/></svg>Flux</div>}
function Picker({children,content,align='end',label}){return <Popover.Root><Popover.Trigger asChild>{children}</Popover.Trigger><Popover.Content aria-label={label} sideOffset={7} align={align} collisionPadding={12} className="pop">{content}</Popover.Content></Popover.Root>}
function Choice({yes,children,onClick}){return <Popover.Close asChild><button className={'choice '+(yes?'yes':'')} onClick={onClick}>{children}{yes&&<Check size={15}/>}</button></Popover.Close>}
function DatePicker(){
 const {d}=useStore()
 return <div className="datePicker"><button disabled={d===13} aria-label="前一天" onClick={()=>day(d+1)}><ChevronLeft/></button>
 <Picker label="选择日期" content={<><h4>近 14 天</h4><div className="dates">{seq(14).reverse().map(k=><Choice key={k} yes={d===k} onClick={()=>day(k)}>{key(k).slice(5)} {k<2&&dayName(k)}</Choice>)}</div></>}>
 <button><CalendarDays/>{d<2?dayName(d)+' · ':''}{date(d)}<ChevronDown size={14}/></button></Picker><button disabled={!d} aria-label="后一天" onClick={()=>day(d-1)}><ChevronRight/></button></div>
}
function Proxy(){
 const {data,on}=useStore()
 return <div className="proxy"><Picker label="Clash 模式" content={<><h4>切换 Clash 运行模式</h4>{[['rule','规则'],['global','全局'],['direct','直连']].map(([mode,name])=><Choice key={mode} yes={data.mode===mode} onClick={()=>window.flux.mode(mode)}>{name}</Choice>)}</>}><button disabled={!data.mode}>Clash · {({rule:'规则',global:'全局',direct:'直连'})[data.mode]||'未连接'}<ChevronDown size={14}/></button></Picker>采集<Switch aria-label="采集流量" checked={on} onCheckedChange={value=>{set({on:value});window.flux.capture(value)}}/></div>
}
function Sort(){
 const {d,sort}=useStore()
 return <div className="seg">{[['n','累计流量'],['current','实时速率']].map(([k,s])=><button key={k} disabled={!!d&&k==='current'} title={d&&k==='current'?'历史日期仅显示累计用量':s} onClick={()=>set({sort:k})} className={sort===k?'active':''}>{s}</button>)}</div>
}
function Filter(){const q=useStore(s=>s.query);return <label className="filter"><Search size={15}/><input aria-label="搜索应用" placeholder="搜索应用" value={q} onChange={e=>set({query:e.target.value})}/>{q&&<button aria-label="清空" onClick={()=>set({query:''})}><X size={14}/></button>}</label>}
function Curve({data,color,id,mini=false}){
 const W=mini?120:720,H=mini?32:156
 const pts=data.map((v,i)=>[i*W/(data.length-1),H-2-v*(H-6)])
 let line='M'+pts[0]
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i-1],[xx,yy]=pts[i],w=(xx-x)*.42
  line+=' C'+[x+w,y,xx-w,yy,xx,yy]
 }
 return <><defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity={mini?.22:.36}/><stop offset="1" stopColor={color} stopOpacity=".015"/></linearGradient></defs>
 <path fill={'url(#'+id+')'} d={line+' L'+W+' '+H+'H0Z'}/><path stroke={color} strokeWidth={mini?1.6:2.3} fill="none" vectorEffect="non-scaling-stroke" d={line}/></>
}
function Split({a}){return <div className="split"><span><ArrowDownLeft/>下载 <b>{amount(a.down)}</b></span><span><ArrowUpRight/>上传 <b>{amount(a.up)}</b></span></div>}
function Trend({rows}){
 const {d}=useStore(),[hover,focus]=useState(null),[kind,change]=useState('all')
 useEffect(()=>focus(null),[d])
 const vals=up=>seq(24).map(h=>sum(rows.map(a=>up?a.uploads[h]:a.hours[h]-a.uploads[h])))
 const down=vals(false),up=vals(true),all=down.map((x,i)=>x+up[i]),series=kind==='up'?up:kind==='down'?down:all
 const peak=series.indexOf(Math.max(...series)),h=hover??peak,max=Math.max(1,...series)*1.23
 const x=h/(series.length-1)*100
 return <><div className="between"><h3>{d?'当日':'今日'}代理流量</h3><Picker label="流量方向" content={<>{[['all','全部流量'],['down','仅下载'],['up','仅上传']].map(([k,s])=><Choice key={k} yes={kind===k} onClick={()=>change(k)}>{s}</Choice>)}</>}><button className="quiet">{kind==='all'?'全部流量':kind==='up'?'仅上传':'仅下载'} <ChevronDown size={14}/></button></Picker></div>
 <div className="metric"><strong>{amount(sum(series))}</strong><Split a={{down:sum(down),up:sum(up)}}/></div>
 <div className="trend" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();focus(Math.max(0,Math.min(series.length-1,Math.round((e.clientX-r.left)/r.width*(series.length-1)))))}} onPointerLeave={()=>focus(null)}>
 <svg width="100%" height="100%" viewBox="0 0 720 156" preserveAspectRatio="none">
 {[18,63,108,154].map(y=><path key={y} d={'M0 '+y+'H720'} stroke="var(--line)" strokeDasharray="4 5"/>)}
 {kind!=='up'&&<Curve data={series.map(n=>n/max)} color="var(--download)" id="down"/>}
 {kind!=='down'&&<Curve data={up.map(n=>n/max)} color="var(--upload-tone)" id="up"/>}</svg>
 <div className="needle" style={{'--tone':kind==='up'?'var(--upload-tone)':'var(--download)',left:x+'%',top:(1-series[h]/max)*96+1.4+'%'}}><i/></div>
 <div className="tip" style={{left:'clamp(62px,'+x+'%,100% - 62px)'}}>{hover===null?'峰值 ':''}{pad(h)}:00 <b>{amount(series[h])}</b></div>
 <div className="ticks">{seq(8).map(i=><span key={i}>{pad(Math.round((series.length-1)*i/7))}:00</span>)}</div>
 </div></>
}
function Share({rows}){
 const [over,setOver]=useState(null)
 const allApps=()=>{set({query:''});document.querySelector('.table')?.scrollIntoView({behavior:'smooth'})}
 const list=sorted(rows,'n'),parts=[...list.slice(0,4),{name:'其他应用',color:'var(--rest)',n:total(list.slice(4))}]
 if(parts.at(-1).n===0)parts.pop()
 const all=total(rows)
 return <><h3>应用流量占比</h3><div className="distribution" onMouseLeave={()=>setOver(null)}><div className="ring"><svg viewBox="0 0 120 120">{parts.map((a,i)=><circle key={a.name} cx="60" cy="60" r="50" fill="none" stroke={a.color} strokeWidth={over===i?16:13} pathLength="100" strokeDasharray={(Math.max(.01,100*a.n/all-.7))+' 100'} strokeDashoffset={-100*total(parts.slice(0,i))/all} transform="rotate(-90 60 60)" onMouseEnter={()=>setOver(i)} onClick={()=>i===4?allApps():select(a)}/>)}</svg><div>{!parts[over]?<><strong>{rows.length}</strong>个代理应用</>:<><strong>{pct(parts[over].n,all)}</strong>{amount(parts[over].n)}</>}</div></div>
 <div className="legend">{parts.map((a,i)=><button key={a.name} onMouseEnter={()=>setOver(i)} onClick={()=>i===4?allApps():select(a)}><i style={{background:a.color}}/><Name a={a}/><b>{pct(a.n,all)}</b></button>)}</div></div></>
}
function Tile({id,children}){
 const {attributes,listeners,setNodeRef,transform,transition,isDragging}=useSortable({id})
 return <div ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition,zIndex:isDragging?4:1}} className={'card tile '+id}><button {...attributes} {...listeners} title="拖动调整卡片位置" aria-label="拖动卡片" className="grab"><GripVertical size={17}/></button>{children}</div>
}
function Tiles({rows}){
 const {order}=useStore()
 return <DndContext collisionDetection={closestCenter} onDragEnd={({active,over})=>{if(over&&active.id!==over.id)set({order:arrayMove(order,0,1)})}}><SortableContext items={order} strategy={rectSwappingStrategy}><div className="tiles">{order.map(id=><Tile key={id} id={id}>{id==='wide'?<Trend rows={rows}/>:<Share rows={rows}/>}</Tile>)}</div></SortableContext></DndContext>
}
function Overview({rows}){
 const {d,sort,query}=useStore(),list=sorted(rows,sort,query)
 const [spot,peek]=useState(null)
 const maximum=Math.max(...rows.flatMap(a=>a.hours))
 const top=rows.reduce((best,a)=>a.hours[a.peak]>best.hours[best.peak]?a:best)
 const volume=top.hours[top.peak],share=pct(targets(top,top.peak)[0][1],volume)
 return <><Tiles rows={rows}/>
 <button className="highlight card" onClick={()=>select(top,top.peak)}>
 <span className="pulse"><Activity size={18}/></span><b>单应用峰值</b><span>{span(top.peak,d)}</span><span className="flexName"><Icon a={top} size={27}/><Name a={top}/></span>
 <strong>{amount(volume)}</strong><span className="hostHint">{targets(top,top.peak)[0][0]} 占 {share}</span><span className="jump">查看明细 <ArrowRight size={16}/></span></button>
 <section className="card table"><div className="between tableHead"><h3>应用排行 <small>{list.length}</small></h3><div className="row"><Filter/><Sort/></div></div>
 <div className="matrix labels"><span>#</span><span>应用名称</span><span className="timeline">{['00','06','12','18','24'].map(t=><small key={t}>{t}:00</small>)}</span><button onClick={()=>set({sort:'n'})}>累计流量 {sort==='n'&&<ArrowDown size={14}/>}</button><span>流量占比</span><button disabled={!!d} onClick={()=>set({sort:'current'})}>{d?'峰值时段':'实时速率'} {sort==='current'&&<ArrowDown size={14}/>}</button><span/></div>
 {list.map((a,i)=><motion.div layout="position" key={a.i} className="matrix usage" onClick={()=>select(a)}>
 <span>{i+1}</span><button className="flexName"><Icon a={a}/><Name a={a}/></button>
 <div className="timeline" onMouseLeave={()=>peek(null)}>{a.hours.map((val,j)=><button key={j} aria-label={a.name+' '+j+' 时 '+amount(val)} disabled={!d&&j>new Date().getHours()} style={{background:colorAt(val,maximum)}} onMouseEnter={()=>peek([a.i,j])} onClick={e=>{e.stopPropagation();select(a,j)}}>{spot?.[0]===a.i&&spot[1]===j&&<small>{pad(j)}:00 · {amount(val)}</small>}</button>)}</div>
 <b>{amount(a.n)}</b><span className="prop"><i><i style={{width:pct(a.n,total(rows)),background:a.color}}/></i>{pct(a.n,total(rows))}</span>
 <span className={sort==='current'?'accent':''}>{d?pad(a.peak)+':00':speed(a.current)}</span><ChevronRight size={16}/></motion.div>)}
 {!list.length&&<p className="empty">没有匹配的应用</p>}</section></>
}
function colorAt(val,max){return 'var(--s'+(val?Math.ceil(5*Math.sqrt(val/max)):0)+')'}
function Live(){
 const {d,on,data}=useStore()
 return <span className="live">{d?<History size={14}/>:<i className={'dot '+(!on||!data.connected?'off':'')}/>}{d?'历史记录':on?'代理流量':'更新暂停'}<span>{data.status}</span></span>
}
function Detail({rows}){
 const {app,d,h}=useStore(),a=rows.find(x=>x.i===app)||rows[0],hour=h??a.peak
 const yesterday=d<13?daily(useStore.getState().data,d+1).find(x=>x.i===a.i)?.hours[hour]??null:null
 const domains=targets(a,hour),vals=domains.map(t=>t[1]),n=sum(vals),peak=a.hours[a.peak]
 const [hover,focus]=useState(null),k=hover??hour
 useEffect(()=>focus(null),[app,d])
 return <motion.div className="detail" key={a.i} initial={{opacity:.3,y:4}} animate={{opacity:1,y:0}}>
 <div className="between identity"><div className="row"><Icon a={a} size={58}/><div><h2><Name a={a}/></h2><span>{date(d)} · 占当日总流量 {pct(a.n,total(rows))}</span></div></div><div className="rate"><Activity size={16}/>{d?'峰值 '+pad(a.peak)+':00':speed(a.current)}</div></div>
 <div className="detailNums">{[['累计流量',a.n,Layers3],['下载流量',a.down,ArrowDownLeft],['上传流量',a.up,ArrowUpRight]].map(([s,value,I])=><div key={s}><span><I size={16}/>{s}</span><strong>{amount(value).split(' ')[0]} <em>{amount(value).split(' ')[1]}</em></strong></div>)}</div>
 <div className="between"><h3>分时流量</h3><div className="chartKey"><span/>下载<span/>上传</div></div>
 <div className="bars" onMouseLeave={()=>focus(null)}>
 {a.hours.map((value,j)=><button key={j} aria-label={pad(j)+' 时 '+amount(value)} className={(hour===j?'selected ':'')+(hover===j?'hover':'')} disabled={!d&&j>new Date().getHours()} onClick={()=>set({h:j})} onMouseEnter={()=>{if(d||j<=new Date().getHours())focus(j)}}><div style={{height:Math.max(1,100*value/peak)+'%'}}>{value>0&&<i style={{height:a.uploads[j]/value*100+'%'}}/>}</div>{j%3===0&&<small>{pad(j)}:00</small>}{k===j&&<strong style={{bottom:'calc('+Math.max(1,100*value/peak)+'% + 5px)'}}>{amount(value)}</strong>}</button>)}</div>
 <div className="between chosen"><span><Clock3 size={15}/>{span(hour,d)}<b>{amount(n)}</b></span>{hour!==a.peak?<button onClick={()=>set({h:null})}>回到峰值 <TrendingUp size={15}/></button>:<small>当日峰值</small>}</div>
 <div className="compare">{yesterday!==null&&<span>前一天同时段 <b>{amount(yesterday)}</b>　{n===yesterday?'持平':(n>yesterday?'多用 ':'少用 ')+amount(Math.abs(n-yesterday))}</span>}<button onClick={()=>changeView('C',{app:a.i,h:hour})}>在热力图中查看 <ArrowRight size={14}/></button></div>
 <div className="insight"><div><Activity size={18}/><b>{n?'主要流量去向':'该时段没有代理流量'}</b></div>{n>0&&<p>{domains[0][0]} 占该时段的 <b>{pct(vals[0],n)}</b>，仅凭域名无法确定具体操作。</p>}</div>
 <div className="between targetHead"><h3>目标域名</h3><small>{span(hour,d)} · {amount(n)}</small></div>
 {n>0&&domains.map(([s],j)=><div className="host" key={s}><Globe2 size={15}/><span title={s}>{s}</span><i><i style={{width:pct(vals[j],n)}}/></i><b>{amount(vals[j])}</b><small>{pct(vals[j],n)}</small></div>)}
 </motion.div>
}
function VariantB({rows}){
 const {sort,app,d,query}=useStore(),list=sorted(rows,sort,query)
 return <div className="console"><aside className="card"><div className="between"><h3>应用排行</h3><Sort/></div><Filter/>
 {list.map((a,i)=><motion.button layout="position" key={a.i} className={'rank '+((rows.find(x=>x.i===app)||rows[0]).i===a.i?'sel':'')} onClick={()=>select(a)}><small>{pad(i+1)}</small><Icon a={a} size={40}/><div><b><Name a={a}/></b><span>{d?pct(a.n,total(rows)):sort==='n'?speed(a.current):amount(a.n)}</span></div><strong>{sort==='current'?speed(a.current):amount(a.n)}</strong></motion.button>)}
 {!list.length&&<p className="empty">没有匹配的应用</p>}</aside><section className="card focus"><Detail rows={rows}/></section></div>
}
function Week(){
 const {d,data}=useStore(),offset=7*Math.floor(d/7),vals=seq(7).map(i=>total(daily(data,offset+i)))
 return <div className="week card">{seq(7).reverse().map(i=>{
 const j=offset+i
 return <button key={i} className={j===d?'chosenDay':''} onClick={()=>day(j)}><span>{j===0?'今天':('周'+'日一二三四五六'[stamp(j).getDay()])}<small>{key(j).slice(5)}</small></span><b>{amount(vals[i])}</b><i><i style={{width:pct(vals[i],Math.max(1,...vals))}}/></i></button>})}</div>
}
function VariantC({rows}){
 const {app,h,d,sort}=useStore(),a=rows.find(x=>x.i===app)||rows[0],hour=h??a.peak,domains=targets(a,hour),vals=domains.map(t=>t[1]),n=sum(vals)
 const [spot,peek]=useState(null),max=Math.max(...rows.flatMap(a=>a.hours))
 const list=sorted(rows,sort)
 return <div className="historyPage"><div className="between weekHead"><h3>{d>=7?'前 7 天':'近 7 天'} · 每日用量</h3><div className="weeks"><button aria-label="上一周" disabled={d>=7} onClick={()=>day(d+7)}><ChevronLeft size={16}/></button><button aria-label="下一周" disabled={d<7} onClick={()=>day(d-7)}><ChevronRight size={16}/></button></div></div>
 <Week/><div className="card historyCard">
 <div className="between heatTitle"><div className="row"><h2>应用时段分布</h2><Sort/></div><div className="scale">少 {seq(6).map(i=><i key={i} style={{background:'var(--s'+i+')'}}/>)} 多</div></div>
 <div className="heatScroll"><div className="heat"><div className="heatRow axis"><span>代理应用</span>{seq(24).map(j=><span key={j}>{pad(j)}</span>)}<span>{sort==='current'?'实时速率':'累计流量'}</span></div>
 {list.map(a=><div className={'heatRow '+(a.i===app?'hotRow':'')} key={a.i}>
 <button onClick={()=>select(a)}><Icon a={a} size={30}/><Name a={a}/></button>
 {a.hours.map((val,j)=><button key={j} disabled={!d&&j>new Date().getHours()} aria-label={a.name+' '+j+' 时 '+amount(val)} className={'cell '+(a.i===(rows.find(x=>x.i===app)||rows[0]).i&&hour===j?'hot':'')} style={{background:colorAt(val,max)}} onMouseEnter={()=>peek([a.i,j])} onMouseLeave={()=>peek(null)} onClick={()=>set({app:a.i,h:j})}>{spot?.[0]===a.i&&spot[1]===j&&<span>{pad(j)}:00 · {amount(val)}</span>}</button>)}
 <button onClick={()=>select(a)}>{sort==='current'?speed(a.current):amount(a.n)}<ChevronRight size={14}/></button></div>)}</div></div>
 </div><div className="snapshot card"><div className="row"><Icon a={a} size={45}/><div><h3><Name a={a}/></h3><small>{span(hour,d)}</small></div></div><b>{amount(n)}</b><p>{n?<>{domains[0][0]} 占此时段 {pct(vals[0],n)}</>:'该时段没有代理流量'}</p><button onClick={()=>select(a,hour)}>查看应用分析 <ArrowRight size={16}/></button></div>
 </div>
}
function App(){
 const {v,d,data,dark}=useStore(),rows=daily(data,d)
 useEffect(()=>window.flux.subscribe(data=>set({data})),[])
 const V={A:Overview,B:VariantB,C:VariantC}[v],idx=keys.indexOf(v),Theme=dark?Sun:Moon
 document.body.className='A fusion '+(dark?'dark':'')
 return <MotionConfig reducedMotion="user"><header><div className="bounds"><Mark/>
 <nav>{[LayoutDashboard,Activity,History].map((I,i)=><button key={i} className={i===idx?'active':''} onClick={()=>changeView(keys[i])}><I size={17}/>{names[i]}</button>)}</nav>
 <Proxy/><button className="theme" aria-label={dark?'浅色模式':'深色模式'} onClick={()=>set({dark:!dark})}><Theme size={17}/></button></div></header>
 <main className="bounds"><div className="between top"><div className="row"><h1>{names[idx]}</h1><Live/></div><div className="row tools">{d?<button className="today" onClick={()=>day(0)}>回到今天</button>:<span className="sumSpeed"><Radio size={15}/>当前速率 <b>{speed(sum(rows.map(a=>a.current)))}</b></span>}<DatePicker/></div></div>
 <motion.div key={v} initial={{opacity:.4,y:4}} animate={{opacity:1,y:0}} transition={{duration:.18}}>{rows.length?<V key={d} rows={rows}/>:<>{v==='C'&&<Week/>}<div className="card empty"><h3>{d?'当天暂无记录':data.status}</h3><p>仅记录采集期间经 Clash 代理的流量。请确认 Clash Verge 已启动并开放本地控制接口。</p></div></>}</motion.div></main></MotionConfig>
}
createRoot(document.getElementById('root')).render(<App/>)
