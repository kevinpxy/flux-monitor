export const seq=n=>Array.from({length:n},(_,i)=>i)
export const sum=xs=>xs.reduce((x,y)=>x+y,0)
export const pad=n=>String(n).padStart(2,'0')
export function stamp(d){const t=new Date();t.setDate(t.getDate()-d);return t}
export function key(d){const t=stamp(d);return [t.getFullYear(),pad(t.getMonth()+1),pad(t.getDate())].join('-')}
export const date=d=>key(d).slice(5).replace('-',' 月 ')+' 日'
export const dayName=d=>['今天','昨天'][d]
export const span=h=>pad(h)+':00 – '+pad(h+1)+':00'
export const amount=n=>n>=1e9?(n/1e9).toFixed(2)+' GB':n>=1e6?(n/1e6).toFixed(2)+' MB':n>=1000?(n/1000).toFixed(1)+' KB':Math.round(n)+' B'
export const speed=n=>amount(n)+'/s'
export function daily(data,d){
 const apps=new Map()
 for(const {app,host,h,up,down} of data.days[key(d)]||[]){
 if(!apps.has(app))apps.set(app,{name:app,i:app,up:0,down:0,hours:seq(24).fill(0),uploads:seq(24).fill(0),targets:seq(24).map(()=>[])})
 const a=apps.get(app)
 a.up+=up;a.down+=down;a.hours[h]+=up+down;a.uploads[h]+=up;a.targets[h].push([host,up+down])
 }
 return [...apps.values()].sort((a,b)=>b.up+b.down-a.up-a.down).map((a,i)=>({...a,n:a.up+a.down,current:d?0:data.rates[a.i]||0,peak:a.hours.indexOf(Math.max(...a.hours)),color:'var(--'+(['one','two','three','four','five','six','seven','eight'][i]||'rest')+')'}))
}
export const targets=(a,h)=>a.targets[h].slice().sort((x,y)=>y[1]-x[1])
