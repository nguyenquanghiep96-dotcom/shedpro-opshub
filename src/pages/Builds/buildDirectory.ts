import {hasLegacySampleSteps,productionSteps,localTime,initialBuild, type Build} from './model'
import {inventory,demoModels} from './inventory'

const rose = 'Rose MNF (Demo Dev)'
const harrisonburg = 'Rose Store - Harrisonburg'
const qa = 'Rose - QA Location A'

function sample(id:string, serial:string, store:string, date:string, colors:string, note='', manufacturer=rose, queue=false) {
  return {id, serial, store, date, colors, note, manufacturer, queue}
}
export const samples = [
  ...Object.entries(demoModels).map(([id,m])=>sample(id,id,harrisonburg,m.date,m.colors,m.note)),
  sample('rose-tbd','RS-1048',harrisonburg,'2026-11-30','Ivory / White / Black','Install double doors'),
  sample('rose-test-27','RS-1047',qa,'2026-11-27','Sand / White / Slate','Match siding sample'),
  sample('rose-test-26','TEST',qa,'2026-11-26','Beige - 0 /N/A/N/A'),
  sample('031626-811','031626-811',harrisonburg,'','Graphite/[AT]Gray/Charcoal','Tax 03161138'),
  sample('12211','12211',qa,'2026-10-23','Barn Red / White / Slate','Check trim finish'),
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
  const ids=new Set(Object.keys(demoModels))
  for(const key of Object.keys(localStorage)){
    const match=/^opshub\.builds\.(.+)\.inline$/.exec(key)
    if(match&&!samples.some(s=>s.id===match[1])&&!Object.hasOwn(inventory,match[1]))ids.add(match[1])
  }
  return [...ids]
}
export function readBuild(serial:string):Build {
  const sampleBuild=samples.some(s=>s.id===serial)||Object.hasOwn(inventory,serial)
  function upgrade(build:Build):Build{
    if(!sampleBuild||!hasLegacySampleSteps(build.steps))return build
    return {...build,steps:productionSteps().map(step=>build.steps.find(old=>old.id===step.id)??step),
      archivedSteps:[...(build.archivedSteps??[]),...build.steps.filter(s=>s.id==='serial'||s.id==='builder')]}
  }
  const prefix='opshub.builds.'+serial
  try {
    const current=localStorage.getItem(prefix+'.inline')
    if(current){const build=upgrade(JSON.parse(current));if(serial==="031626-811" && build.scheduledDay===undefined)build.scheduledDay=localTime().slice(0,10);return build}
    const saved=localStorage.getItem(prefix+'.four-steps') ?? localStorage.getItem(prefix+'.v1')
    if(saved){
      const old:Build=JSON.parse(saved)
      return upgrade({...old,steps:initialBuild.steps.map(t=>{
        const s=old.steps.find(v=>v.id===t.id || (serial==='222002W' && t.id==='approval' && v.id==='production-0'))
        return s?{...s,id:t.id,name:t.name,completed:t.id==='serial'&&(!s.by.trim()||!s.scheduled)?'':s.completed}:t
      })})
    }
  } catch { /* Start with the sample when local storage is unavailable. */ }
  if(!sampleBuild)return initialBuild
  const model=demoModels[serial]
  if(model)return {...initialBuild,steps:productionSteps(),sourceTemplateId:'standard',builderId:'first',builder:'Rose Builder',scheduledDay:model.date,due:model.due,note:model.note,scheduleNote:model.note}
  const steps=productionSteps()
  if(serial!=='rose-tbd')steps[0]={...steps[0],completed:'2026-11-27T09:00',by:'Hiep Nguyen'}
  const studio=serial==='031626-811'
  return {...initialBuild,sourceTemplateId:'standard',steps,note:samples.find(s=>s.id===serial)?.note??'',
    scheduledDay:studio?localTime().slice(0,10):'',builder:studio?'Rose Builder':'',builderId:studio?'first':undefined}
}
