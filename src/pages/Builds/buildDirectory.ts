import {initialBuild, type Build} from './model'
import {inventory} from './inventory'

const rose = 'Rose MNF (Demo Dev)'
const harrisonburg = 'Rose Store - Harrisonburg'
const qa = 'Rose - QA Location A'

function sample(id:string, serial:string, store:string, date:string, colors:string, note='', manufacturer=rose, queue=false) {
  return {id, serial, store, date, colors, note, manufacturer, queue}
}
export const samples = [
  sample('rose-tbd','TBD',harrisonburg,'2026-11-30','N/A/N/A/Black','Huy Mai'),
  sample('rose-test-27','TEST',qa,'2026-11-27','Beige - 0 /N/A/N/A'),
  sample('rose-test-26','TEST',qa,'2026-11-26','Beige - 0 /N/A/N/A'),
  sample('031626-811','031626-811',harrisonburg,'','Graphite/[AT]Gray/Charcoal','Tax 03161138'),
  sample('12211','12211',qa,'2026-10-23','Red/Red/Red'),
  sample('031326-804_25361_1789461224','031326-804_25361_1789461224',harrisonburg,'2026-09-15','Light Stone/Graphite/Purple','Tax 03121106'),
  sample('031626-811_26426_1789461115','031626-811_26426_1789461115',harrisonburg,'2026-09-15','Graphite/[AT]Gray/Charcoal','Tax 03161138'),
  sample('ABC123_123','ABC123_123','All Star Outdoors','2026-06-30','Hunter Green/Brown/Sydney -…','order note'),
  sample('SLRTO002','SLRTO002',qa,'2026-06-18','Gray Black/TG-Brown/Charcoa…'),
  sample('INV16041453','INV16041453',qa,'2026-06-02','Taupe/[AT]Gray/Weather Wood'),
  sample('TZ001_232','TZ001_232',harrisonburg,'2026-06-02','Full White/Gray Test/Gray T…','Testtimezone 01061504'),
  sample('PSB-2','PSB-2','QA Shepro Store','2025-05-28','Dark Blue/Dark Blue/Dark Bl…','','QA Shepro Manufacturer',true),
]
export function displaySerial(id:string) {
  return samples.find(row=>row.id===id)?.serial ?? id
}
export function directoryIds() {
  const ids=new Set([...samples.map(row=>row.id),...Object.keys(inventory)])
  for(const key of Object.keys(localStorage)){
    const match=/^opshub\.builds\.(.+)\.inline$/.exec(key)
    if(match)ids.add(match[1])
  }
  return [...ids]
}
export function readBuild(serial:string):Build {
  const prefix='opshub.builds.'+serial
  try {
    const current=localStorage.getItem(prefix+'.inline')
    if(current) return JSON.parse(current)
    const saved=localStorage.getItem(prefix+'.four-steps') ?? localStorage.getItem(prefix+'.v1')
    if(saved){
      const old:Build=JSON.parse(saved)
      return {...old,steps:initialBuild.steps.map(t=>{
        const s=old.steps.find(v=>v.id===t.id || (serial==='222002W' && t.id==='approval' && v.id==='production-0'))
        return s?{...s,id:t.id,name:t.name,completed:t.id==='serial'&&(!s.by.trim()||!s.scheduled)?'':s.completed}:t
      })}
    }
  } catch { /* Start with the sample when local storage is unavailable. */ }
  const row=samples.find(item=>item.id===serial)
  if(!row)return initialBuild
  const studio=serial==='031626-811'
  const completedId=studio?'builder':serial==='INV16041453'?'approval':'serial'
  const firstTwo=completedId==='approval'?['serial','approval']:['approval',completedId]
  const order=[...firstTwo,studio?'serial':'builder','inspection']
  const steps=order.map(id=>{
    const step=initialBuild.steps.find(s=>s.id===id)!
    const done=firstTwo.includes(id)
    return {...step,completed:done?(row.date||'2026-09-15')+'T08:00':'',scheduled:id===(studio?'serial':'builder')&&row.date?row.date+'T08:00':''}
  })
  return {...initialBuild,steps,note:row.note,builder:studio?'Rose Builder':'',builderId:studio?'first':undefined}
}
