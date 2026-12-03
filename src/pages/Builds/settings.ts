import {useState,useEffect} from 'react'
import {hasLegacySampleSteps,productionSteps,initialBuild, newStep, type Build, type InspectionItem, type Finding} from './model'
import {samples} from './buildDirectory'
import {inventory,demoModels} from './inventory'

export type Builder = {id:string, first:string, last:string, abbreviation:string, active:boolean}
export type Template = {id:string, name:string, exampleVersion?:number, active?:boolean, productLines?:string[], steps:{id:string, name:string, notify:boolean, description?:string, conditional?:boolean}[], checks:string[], hiddenChecks?:string[]}
export type Manufacturer = {
  id:string, name:string, builders:Builder[], checks:InspectionItem[], templates:Template[], defaultId:string
}

export const productLines=['Barn','Classic Cottage','Cabin','Lean-To']
export const allProducts='All Products'
export function assignedLines(t:Template){
  return t.productLines??(t.active===false?[]:[allProducts])
}
export function matchingTemplates(company:Manufacturer,line:string){
  return company.templates.filter(t=>{
    const lines=assignedLines(t)
    return t.steps.length&&(lines.includes(allProducts)||lines.includes(line))
  })
}
export function preferredTemplate(matches:Template[],line:string,defaultId:string){
  const specific=matches.filter(t=>assignedLines(t).includes(line))
  const pool=specific.length?specific:matches
  return pool.find(t=>t.id===defaultId)??(pool.length===1?pool[0]:undefined)
}
export const sampleChecks:InspectionItem[] = [
  {id:'layout', name:'Dimensions and opening placement', maxPoints:0},
  {id:'openings', name:'Door and window operation', maxPoints:3, scoringGuide:'1 · Minor adjustment. 2 · Repair required. 3 · Replacement required.'},
  {id:'exterior', name:'Roof, siding and trim finish', maxPoints:0},
]
export function manufacturer(id:string, name:string):Manufacturer {
  return {id,name,builders:[], checks:[],defaultId:'standard',
    templates:[{id:'standard',name:'Standard build',exampleVersion:2,steps:productionSteps().map(({id,name,notify})=>({id,name,notify})),checks:[]}]}
}
const key='opshub.manufacturer-settings.v1'
export function readManufacturers():Manufacturer[] {
  const saved=localStorage.getItem(key)
  if(saved){
    const list:Manufacturer[]=JSON.parse(saved)
    let changed=false
    for(const company of list){
      const standard=company.templates.find(t=>t.id==='standard'&&t.name==='Standard build')
      if(standard){standard.name='ShedPro Template';changed=true;if(!company.templates.some(t=>t.id==='barns'))company.templates.push({...structuredClone(standard),id:'barns',name:'Barns',productLines:['Barn']})}

      for(const template of company.templates){
        if(template.exampleVersion||!(template.id==='standard'||template.name==='ShedPro Template'||template.name==='Barns'))continue
        if(hasLegacySampleSteps(template.steps)){
          template.steps=productionSteps().map(step=>template.steps.find(old=>old.id===step.id)??step)
        }
        template.exampleVersion=2
        changed=true
      }
    }
    if(changed)localStorage.setItem(key,JSON.stringify(list))
    return includeQueueManufacturer(list)
  }
  return includeQueueManufacturer(Object.values(inventory).map((item,i)=>{
    const m=manufacturer(['five-star','hometown','rose'][i],item.manufacturer)
    m.checks=structuredClone(sampleChecks)
    m.templates[0].checks=m.checks.map(c=>c.id)
    if(m.templates[0].id==='standard'){
      m.templates[0].name='ShedPro Template'
      m.templates.push({...structuredClone(m.templates[0]),id:'barns',name:'Barns',productLines:['Barn']})
    }
    const [first,last]=i===2?['Rose','Builder']:['Kris','Zimmerman']
    m.builders.push({id:'first',first,last,abbreviation:first[0]+last[0],active:true})
    return m
  }))
}
function includeQueueManufacturer(list:Manufacturer[]){
  if(!list.some(m=>m.id==='qa-shepro'||m.name==='QA Shepro Manufacturer'))
    list.push(manufacturer('qa-shepro','QA Shepro Manufacturer'))
  return list
}
export function useManufacturers(){
  const [list,setList]=useState(readManufacturers)
  useEffect(()=>{
    function refresh(event:StorageEvent){if(event.key===key||event.key===null)setList(readManufacturers())}
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[])
  return list
}
export function buildCompany(list:Manufacturer[],build:Build,name:string){
  return list.find(m=>build.manufacturerId?m.id===build.manufacturerId:m.name===name)
}
export function resolveAssignment(build:Build,company?:Manufacturer):Build{
  if(!company)return build
  const builder=company.builders.find(b=>build.builderId?b.id===build.builderId:b.first+' '+b.last===build.builder)
  const template=company.templates.find(t=>build.sourceTemplateId?t.id===build.sourceTemplateId:t.name===build.sourceTemplate)
  return {...build,manufacturerId:company.id,builderId:builder?.id??build.builderId,
    builder:builder?builder.first+' '+builder.last:build.builder,
    sourceTemplateId:template?.id??build.sourceTemplateId,sourceTemplate:template?.name??build.sourceTemplate}
}
export function saveManufacturer(value:Manufacturer) {
  const list=readManufacturers()
  const index=list.findIndex(m=>m.id===value.id)
  // Link name-only records while the previous catalog names still resolve.
  if(index>=0){
    const previous=list[index]
    for(const storageKey of Object.keys(localStorage)){
      const match=/^opshub\.builds\.(.+)\.inline$/.exec(storageKey)
      if(!match)continue
      const saved:Build=JSON.parse(localStorage.getItem(storageKey)!)
      const item=inventoryItem(match[1])
      if(!item||buildCompany(list,saved,item.manufacturer)?.id!==previous.id)continue
      if(saved.manufacturerId&&(!saved.builder||saved.builderId)&&(!saved.sourceTemplate||saved.sourceTemplateId))continue
      localStorage.setItem(storageKey,JSON.stringify(resolveAssignment(saved,previous)))
    }
  }
  if(index<0)list.push(value)
  else list[index]=value
  localStorage.setItem(key,JSON.stringify(list))
}
export function findings(items:InspectionItem[]):Finding[]{
  return items.map(item=>({...item,result:'pending',count:0,points:null,note:''}))
}
export const buildKey=(serial:string)=>'opshub.builds.'+serial+'.inline'
export function inventoryItem(serial:string){
  if(Object.hasOwn(inventory,serial))return inventory[serial as keyof typeof inventory]
  const row=samples.find(row=>row.id===serial)
  if(row)return {manufacturer:row.manufacturer,store:row.store,style:demoModels[serial]?.style??''}
  const saved=localStorage.getItem(buildKey(serial))
  return saved?(JSON.parse(saved) as Build).item:undefined
}
export function instantiate(m:Manufacturer,t:Template,store:string):Build {
  return {...initialBuild,note:'',manufacturerId:m.id,sourceTemplateId:t.id,sourceTemplate:t.name,item:{manufacturer:m.name,store,style:''},
    steps:t.steps.map(s=>({...newStep(s.id,s.name),notify:s.notify,description:s.description,conditional:s.conditional,
      ...(s.id==='inspection'?{findings:findings(m.checks.filter(c=>t.checks.includes(c.id)))}:{})}))}
}

export function applyTemplate(build:Build, company:Manufacturer, template:Template):Build {
  const next=instantiate(company,template,build.item?.store??'')
  const steps=next.steps.map(step=>{
    const previous=build.steps.find(s=>s.id===step.id)
    if(!previous)return step
    const merged={...previous,name:step.name,description:step.description,conditional:step.conditional,notify:step.notify}
    if(step.id==='inspection'&&!previous.completed){
      const old=previous.findings??[]
      const selected=step.findings??[]
      merged.findings=selected.map(item=>old.find(r=>r.id===item.id && (r.result!=='pending'||r.note))??item)
      merged.findings.push(...old.filter(r=>(r.result!=='pending'||r.note)&&!selected.some(item=>item.id===r.id)))
    }
    return merged
  })
  for(const step of build.steps){
    const recorded=step.completed||step.scheduled||step.by||step.note||step.findings?.some(r=>r.result!=='pending'||r.note)
    if((recorded||step.id==='inspection')&&!steps.some(s=>s.id===step.id))steps.push(step)
  }
  return {...build,steps,sourceTemplate:template.name,sourceTemplateId:template.id}
}
