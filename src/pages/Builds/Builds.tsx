import {useCrew,phase,crewStep,nextWork} from './workflow'
import {useEffect,useState,type FormEvent} from 'react'
import {Link,useSearchParams} from 'react-router'
import {Printer,PackageCheck,GripVertical,Trash2,ChevronDown,Pencil,ArrowLeft,RotateCw} from 'lucide-react'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Input,Select,Textarea} from '../../imports/DeliveriesContract/ui'
import {localTime,stepTime,type Build,type Step,type InspectionItem} from './model'
import {buildingSheet} from './inventory'
import Worksheet from './Worksheet'
import Inspection from './Inspection'
import {matchingTemplates,inventoryItem,useManufacturers,buildCompany,resolveAssignment,findings,applyTemplate} from './settings'
import './builds.css'

const user='Hiep Nguyen'
import BuildListing from './BuildListing'
import {readBuild,displaySerial} from './buildDirectory'
export default function Builds(){
  const [params]=useSearchParams()
  const id=params.get('build')
  if(!id&&!params.has('tab')&&!params.has('view'))return <BuildListing/>
  const serial=id || 'OT3712'
  if(!inventoryItem(serial))return <div className="build-page"><Frame7/><main className="build-main"><h1>Build not found</h1><Link to="/builds">Back to builds</Link></main></div>
  return <BuildDetails key={serial} serial={serial}/>
}
function withInspection(build:Build,checks:InspectionItem[]):Build{
  return {...build,steps:build.steps.map(step=>{
    if(step.id!=='inspection'||step.findings)return step
    const rows=step.checklist ? step.checklist.map((item,i)=>({
      ...findings([{id:'legacy-'+i,name:item.name,maxPoints:0}])[0],result:item.done?'legacy' as const:'pending' as const
    })) : findings(checks)
    return {...step,findings:rows}
  })}
}
function BuildDetails({serial}:{serial:string}){
  const [params,setParams]=useSearchParams()
  const [notice,setNotice]=useState('')
  const item=inventoryItem(serial)!
  const list=useManufacturers()
  const [stored,setBuild]=useState(()=>{
    const saved=readBuild(serial)
    const company=buildCompany(list,saved,item.manufacturer)
    const template=company?.templates.find(t=>saved.sourceTemplateId?t.id===saved.sourceTemplateId:saved.sourceTemplate?t.name===saved.sourceTemplate:t.id===company.defaultId)
    return withInspection(resolveAssignment(saved,company),company?.checks.filter(c=>template?.checks.includes(c.id))??[])
  })
  const company=buildCompany(list,stored,item.manufacturer)
  const build=resolveAssignment(stored,company)
  const templates=company?(build.productLine?matchingTemplates(company,build.productLine):company.templates):[]
  const [templateChoice,setChoice]=useState('')
  const choice=templates.find(t=>t.id===templateChoice)
  const preview=company&&choice?applyTemplate(build,company,choice):null
  const removed=preview?build.steps.filter(s=>!preview.steps.some(next=>next.id===s.id)):[]
  const builders=company?.builders.filter(b=>b.active)??[]
  const selectedBuilder=build.builderId??builders.find(b=>b.first+' '+b.last===build.builder)?.id??(build.builder?'previous':'')
  const [rescheduling,setRescheduling]=useState(false)
  const [scheduleDirty,setScheduleDirty]=useState(false)
  const [dragTarget,setDragTarget]=useState('')
  const descriptions:Record<string,string>={approval:'Review the order and approve the build for production.',floor:'Skids, joists and floor decking, squared and nailed off.',wall:'Frame and sheath the walls according to the floor plan.',roof:'Install rafters, decking and roofing.',openings:'Fit doors and windows and check their operation.',inspection:'Review the checklist and record the QC result.'}
  const [editing,setEditing]=useState(false)
  function move(index:number,delta:number){
    const steps=[...build.steps]
    steps.splice(index+delta,0,steps.splice(index,1)[0])
    setBuild({...build,steps})
  }
  const crew=useCrew()
  const status=phase(build)
  const work=nextWork(build)
  const current=build.steps.find(s=>s.id==='approval'&&!s.completed)??work??build.steps.find(s=>!s.completed)
  const [rework,setRework]=useState(false)
  const canInspect=!build.inStock&&!build.rejected
  const step=build.steps.find(s=>s.id===params.get('tab'))??current??build.steps[0]
  const expanded=params.get('tab')!=='closed'
  const sheet=buildingSheet(serial,item.style)
  const productionStep=['floor','wall','roof','openings'].includes(step?.id)
  const rows=step?.findings??[]
  const pending=rows.some(r=>r.result!=='clear')
  const worksheet=params.get('view')==='worksheet'
  function navigate(id:string,preview=false){
    setRework(false)
    const next=new URLSearchParams(params)
    if(id)next.set('tab',id);else next.delete('tab')
    if(preview)next.set('view','worksheet');else next.delete('view')
    setParams(next)
  }
  useEffect(()=>{try{localStorage.setItem('opshub.builds.'+serial+'.inline',JSON.stringify(build))}catch{setNotice('Browser storage unavailable')}},[stored,list,serial])
  useEffect(()=>{if(notice){const timer=setTimeout(()=>setNotice(''),2600);return ()=>clearTimeout(timer)}},[notice])
  function update(patch:Partial<Step>, fields:Partial<Build>={}){
    if(patch.completed&&!step.completed)navigate('closed')
    setBuild(prev=>({...prev,...fields,steps:prev.steps.map(s=>s.id===step.id?{...s,...patch}:s)}))
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    const field=(name:string)=>String(data.get(name)??'').trim()
    const completed=step.completed||localTime()
    switch(step.id){
      case 'approval':update({completed,by:step.completed?step.by:user,note:field('note')},{due:field('due')});break
      case 'builder':{
        const assignment=builders.find(b=>b.id===field('builder'))
        const name=assignment?assignment.first+' '+assignment.last:build.builder
        update({completed,by:name},{builder:name,builderId:assignment?.id??build.builderId})
        break
      }
      case 'inspection':if(pending||!canInspect)return;update({completed,by:field('by'),findings:rows},{defects:rows.reduce((n,r)=>n+r.count,0)});break
      default:update({scheduled:field('scheduled'),completed:productionStep?completed:field('completed')||completed,by:field('by'),note:field('note')})
    }
    navigate('closed');setNotice(step.name+' saved')
  }
  if(worksheet)return <div className="build-page"><Frame7/><Worksheet serial={serial} build={build} close={()=>navigate(step?.id??'')}/></div>
  const specs=Object.fromEntries(sheet.specs)
  return <div className="build-page"><Frame7/><main className="build-main">
    <section className="build-overview" aria-label="Building summary">
      <div>
        <div className="serial-heading"><Link aria-label="Back to builds" to={'/builds?'+new URLSearchParams({queue:params.get('queue')||'Build Backlog'})}><ArrowLeft size={18}/></Link><h1>Serial # <Link to={'/inventory/'+serial} state={{from:location.pathname+location.search}}>{displaySerial(serial)}</Link></h1><span className="step-pill build-phase" data-phase={status} role="status"><span className="sr-only">Build status: </span>{status}</span></div>
        <p className="build-product">{sheet.style==='Not recorded'?'Storage Building':sheet.style}{specs.Dimensions && ' · '+specs.Dimensions}</p>
      </div>
      <div className="details-actions">{!crew&&<Btn disabled={build.inStock} onClick={()=>setBuild({...build,inStock:true})} icon={<PackageCheck size={16}/>}>Move to In-Stock</Btn>}<Btn className="worksheet-button" icon={<Printer size={16}/>} onClick={()=>navigate(step?.id??'',true)}>Builder Worksheet</Btn></div>
    </section>
    <div className="builder-workspace production-workspace"><aside className="build-controls role-controls">
<dl className="schedule-building"><div><dt>Product Type</dt><dd>{specs['Product type'] || 'Not recorded'}</dd></div>
        <div><dt>Manufacturer (Brand)</dt><dd>{company?.name || item.manufacturer || 'Ngan Le MFR - 3D Config'}</dd></div></dl>
<h2>Schedule</h2>
      {(crew||!rescheduling)?<><dl className="schedule-summary">{[['Build date',build.scheduledDay],['Builder',build.builder],['Promised date',build.due],['Build Notes',build.scheduleNote]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'—'}</dd></div>)}</dl>{!crew&&<Btn variant="outline" onClick={()=>setRescheduling(true)}>Reschedule</Btn>}</>:
      <form className="crew-task" onChange={e=>{
        const data=new FormData(e.currentTarget)
        setScheduleDirty(data.get('crew')!==selectedBuilder||data.get('schedule')!==(build.scheduledDay??'')||data.get('promised')!==build.due||data.get('notes')!==(build.scheduleNote??''))
      }} key={serial+build.builderId+build.scheduledDay} onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget), builder=builders.find(b=>b.id===data.get('crew'))
        setBuild({...build,builderId:builder?.id??build.builderId,builder:builder?builder.first+' '+builder.last:build.builder,scheduledDay:String(data.get('schedule')),scheduleNote:String(data.get('notes')),due:String(data.get('promised'))})
        setScheduleDirty(false);setRescheduling(false);setNotice('Schedule saved')
      }}><label>Build date<Input type="date" name="schedule" defaultValue={build.scheduledDay}/></label><label>Builder<Select name="crew" defaultValue={selectedBuilder}><option value="">Select crew</option>{builders.map(b=><option key={b.id} value={b.id}>{b.first} {b.last}</option>)}</Select></label><label>Promised date<Input type="date" name="promised" defaultValue={build.due}/></label><label>Build Notes<Textarea name="notes" rows={2} defaultValue={build.scheduleNote}/></label><Btn variant={scheduleDirty?"primary":"outline"} disabled={!scheduleDirty}>Save schedule</Btn><Btn type="button" variant="outline" onClick={()=>{setScheduleDirty(false);setRescheduling(false)}}>Cancel</Btn></form>}

      </aside>
      <div className="builder-steps"><header className="steps-edit"><h2 id="build-steps-heading">Build Steps</h2>{!crew&&<div className="step-template-picker"><label htmlFor="build-template">Template</label><Select aria-label="Build template" id="build-template" value={templateChoice} disabled={build.inStock||build.rejected||!templates.length} onChange={e=>setChoice(e.target.value)}>
      <option value="" disabled hidden>{build.sourceTemplate||'Custom workflow'}</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>}{!crew&&!build.inStock&&<button className="step-secondary" aria-label={editing?'Finish editing steps':'Edit build steps'} onClick={()=>setEditing(!editing)}>{editing?'Done':<><Pencil size={16}/> Edit Steps</>}</button>}</header>{!crew&&choice&&preview&&<div className="template-change-preview"><ol>{preview.steps.map(s=><li key={s.id}>{s.name}</li>)}</ol>{removed.length>0&&<p>Unstarted steps to remove: {removed.map(s=>s.name).join(', ')}</p>}
        <div className="config-actions"><Btn size="sm" onClick={()=>{setBuild(preview);setChoice('');navigate(preview.steps.find(s=>s.id===step?.id)?.id??preview.steps[0].id);setNotice('Template applied')}}>Apply</Btn><Btn size="sm" variant="outline" onClick={()=>setChoice('')}>Cancel</Btn></div></div>}{!build.steps.length&&<p>No steps assigned.</p>}{build.steps.filter(s=>!crew||s.id!=='inspection').map((entry,index)=>{
        const open=expanded&&entry.id===step?.id
        const stepStatus=entry.skipped?'Skipped':entry.completed?'Completed':entry.blocked?'Blocked':entry.started?'Working on':'To do'
        return <section key={entry.id} draggable={editing&&!crew} onDragStart={e=>{e.dataTransfer.setData('application/x-build-step',entry.id);e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>setDragTarget('')} onDragOver={e=>{if(editing){e.preventDefault();setDragTarget(entry.id)}}} onDrop={e=>{
          if(!editing)return
          e.preventDefault()
          const from=build.steps.findIndex(s=>s.id===e.dataTransfer.getData('application/x-build-step'))
          if(from>=0&&from!==index)move(from,index-from)
        }} className={'builder-step'+(editing&&dragTarget===entry.id?' drag-target':'')+(open?' open':'')}><div className="step-row-tools">{editing&&!crew&&<button className="step-tool drag-grip" draggable aria-label={'Reorder '+entry.name} title="Drag to reorder, or use ↑ and ↓" onKeyDown={e=>{const d=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;if(d&&build.steps[index+d]){e.preventDefault();move(index,d)}}} onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-build-step',entry.id)}}><GripVertical size={18}/></button>}<h3><button type="button" aria-expanded={open} onClick={()=>navigate(open?'closed':entry.id)}>
          <span className={'step-index '+(entry.completed?'done-index':'')}>{index+1}</span><span className="step-caption">{entry.name}{entry.completed&&<small>{stepTime(entry.completed)} · {entry.by||'Name not recorded'}</small>}</span>
          <span className={'step-pill '+(entry.skipped?'skipped':entry.completed?'complete':entry.id===current?.id?'working':'')}>{stepStatus}</span><ChevronDown size={18}/></button></h3>{editing&&!crew&&<button className="step-tool" aria-label={"Remove "+entry.name} disabled={entry.conditional||['approval','inspection'].includes(entry.id)} onClick={()=>{if(window.confirm('Remove '+entry.name+'?'))setBuild({...build,archivedSteps:[...(build.archivedSteps??[]),entry],steps:build.steps.filter(s=>s.id!==entry.id)})}}><Trash2 size={17}/></button>}</div>
          {open&&<div className="accordion-form"><div className="step-description"><p>{entry.description||descriptions[entry.id]||entry.name}</p>
          {entry.completed&&!build.inStock&&<Btn className="step-revert" variant="outline" size="sm" icon={<RotateCw size={16}/>} onClick={()=>{navigate(entry.id);setBuild({...build,steps:build.steps.map(s=>s.id===entry.id?{...s,completed:'',started:'',blocked:'',skipped:false,by:''}:s)})}}>Revert</Btn>}</div>

      {entry.blocked&&<p>Blocked · {entry.blocked} <Btn variant="outline" onClick={()=>update({blocked:''})}>Clear blocker</Btn></p>}
      {entry.completed?<div className="step-read">
        {entry.id==='approval'&&<p>Due on: {build.due||'Not set'}</p>}
        {entry.completed&&<p>Completed by {entry.by||'Unknown'}</p>}
        {['builder','inspection'].includes(entry.id)&&<p>Builder: {build.builder||'Unassigned'}</p>}
        {entry.id==='inspection'&&<Inspection rows={rows} locked={!!entry.completed||!canInspect} onChange={findings=>update({findings})}/>}
        {entry.id!=='inspection'&&<p>Notes: {entry.note||'—'}</p>}

      </div>:<>
      <fieldset disabled={build.inStock||build.rejected}>
      <form key={step.id+'-'+step.completed} className="detail-fields" onSubmit={save}>
        {step.id==='approval'?<><label>Due On<Input type="date" name="due" defaultValue={build.due}/></label>
          <label>Approved by<Input disabled value={step.completed&&step.by?step.by:user}/></label></>:
        step.id==='builder'?<label>Builder<Select key={selectedBuilder} name="builder" defaultValue={selectedBuilder} required><option disabled value="">Select a builder…</option>{build.builder&&!builders.some(b=>b.id===selectedBuilder)&&<option value={selectedBuilder}>{build.builder} (previous assignment)</option>}{builders.map(b=><option key={b.id} value={b.id}>{b.first} {b.last}{b.abbreviation?' · '+b.abbreviation:''}</option>)}</Select></label>:
        step.id==='inspection'?<><Inspection rows={rows} locked={false} onChange={next=>update({findings:next})}/><label>Builder<Input readOnly value={build.builder||'Unassigned'}/></label>
          <label>Inspected by<Input name="by" required pattern=".*\S.*" defaultValue={step.by||user}/></label></>:
        productionStep?<label>Completed by<Input name="by" required pattern=".*\S.*" defaultValue={step.by||user}/></label>:
        <div className="full-width serial-fields"><label>Scheduled For<Input type="datetime-local" name="scheduled" required={step.id==='serial'} defaultValue={step.scheduled}/></label>
          <label>Completed On<Input type="datetime-local" name="completed" required={step.id==='serial'} defaultValue={step.completed}/></label>
          <label>Completed By<Input name="by" required={step.id==='serial'} pattern={step.id==='serial'?'.*\\S.*':undefined} defaultValue={step.by}/></label></div>}
        {!['builder','inspection'].includes(step.id)&&<label className="full-width">Notes<Textarea rows={3} name="note" defaultValue={step.note}/></label>}
        <div className="full-width build-end">{entry.completed&&<Btn type="button" variant="outline" onClick={()=>navigate('closed')}>Cancel</Btn>}{!entry.completed&&entry.id!=='inspection'&&<button type="button" className="step-secondary" onClick={()=>update({skipped:true,completed:localTime(),by:user,blocked:''})}>Skip</button>}{step.id==='inspection'&&pending&&!step.completed&&<small> {rows.some(r=>r.result==='defects')?'Send failed work back to the crew for correction.':'Pass each item to complete inspection.'}</small>}{step.id==='inspection'&&!step.completed&&<Btn type="button" variant="outline" aria-expanded={rework} onClick={()=>setRework(!rework)}>Send back to crew</Btn>}{<Btn disabled={!!entry.blocked||(step.id==='inspection'&&pending)}>{entry.completed?'Save':entry.id==='inspection'?'Pass QC':'Complete Step'}</Btn>}</div>
      </form></fieldset>      {entry.id==='inspection'&&canInspect&&!entry.completed&&rework&&<form className="crew-task" onSubmit={e=>{
        e.preventDefault();const data=new FormData(e.currentTarget), reason=String(data.get('reason')).trim()
        if(!reason)return
        setBuild({...build,steps:build.steps.map(s=>s.id===data.get('target')?{...s,completed:'',skipped:false,by:'',started:'',note:'QC rework · '+reason}:s.id==='inspection'?{...s,findings:s.findings?.map(f=>({...f,result:'pending',count:0,points:null}))}:s)})
        setRework(false);navigate(String(data.get('target')))
      }}><label>Step to redo<Select required name="target">{build.steps.filter(crewStep).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</Select></label><label>What needs fixing?<Textarea name="reason" required/></label><Btn>Return for rework</Btn></form>}
</>}</div>}</section>})}</div></div>{notice&&<div className="build-toast" role="status">{notice}</div>}</main></div>
}
