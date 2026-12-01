import {useEffect,useState,type FormEvent} from 'react'
import {Link,useSearchParams} from 'react-router'
import {Printer,PackageCheck} from 'lucide-react'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Input,Select,Textarea} from '../../imports/DeliveriesContract/ui'
import {isRemovalLocked,newStep,localTime,stepTime,type Build,type Step,type InspectionItem} from './model'
import Sidebar from './Sidebar'
import Worksheet from './Worksheet'
import Inspection from './Inspection'
import {inventoryItem,useManufacturers,buildCompany,resolveAssignment,findings,applyTemplate} from './settings'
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
  const templates=company?.templates.filter(t=>t.steps.length)??[]
  const [templateChoice,setChoice]=useState('')
  const choice=templates.find(t=>t.id===templateChoice&&t.active!==false)
  const preview=company&&choice?applyTemplate(build,company,choice):null
  const removed=preview?build.steps.filter(s=>!preview.steps.some(next=>next.id===s.id)):[]
  const builders=company?.builders.filter(b=>b.active)??[]
  const selectedBuilder=build.builderId??builders.find(b=>b.first+' '+b.last===build.builder)?.id??(build.builder?'previous':'')
  const step=build.steps.find(s=>s.id===params.get('tab')) ?? build.steps.find(s=>s.id==='approval') ?? build.steps[0]
  const [draft,setDraft]=useState<Step|null>(null)
  const visibleSteps=[...build.steps]
  if(draft){
    const inspection=visibleSteps.findIndex(s=>s.id==='inspection')
    visibleSteps.splice(inspection<0?visibleSteps.length:inspection,0,draft)
  }
  const visibleStep=draft??step
  const rows=step?.findings??[]
  const pending=rows.some(r=>r.result==='pending'||(r.result==='defects'&&r.count<1))
  const worksheet=params.get('view')==='worksheet'
  function navigate(id:string,preview=false){
    const next=new URLSearchParams(params)
    if(id)next.set('tab',id);else next.delete('tab')
    if(preview)next.set('view','worksheet');else next.delete('view')
    setParams(next)
  }
  useEffect(()=>{try{localStorage.setItem('opshub.builds.'+serial+'.inline',JSON.stringify(build))}catch{setNotice('Browser storage unavailable')}},[stored,list,serial])
  useEffect(()=>{if(notice){const timer=setTimeout(()=>setNotice(''),2600);return ()=>clearTimeout(timer)}},[notice])
  function update(patch:Partial<Step>, fields:Partial<Build>={}){
    setBuild(prev=>({...prev,...fields,steps:prev.steps.map(s=>s.id===step.id?{...s,...patch}:s)}))
  }
  function removeStep(target:Step){
    if(isRemovalLocked(target)||!window.confirm('Remove '+target.name+' and its step record from this build?'))return
    const index=build.steps.findIndex(s=>s.id===target.id)
    const steps=build.steps.filter(s=>s.id!==target.id)
    setBuild(prev=>({...prev,steps}))
    if(step?.id===target.id)navigate(steps[Math.min(index,steps.length-1)]?.id??'')
    setNotice('Step removed')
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
      case 'inspection':if(pending)return;update({completed,by:field('by')},{defects:rows.reduce((n,r)=>n+r.count,0)});break
      default:update({scheduled:field('scheduled'),completed:field('completed'),by:field('by'),note:field('note')})
    }
    setNotice(step.name+' saved')
  }
  if(worksheet)return <div className="build-page"><Frame7/><Worksheet serial={serial} build={build} close={()=>navigate(step?.id??'')}/></div>
  return <div className="build-page"><Frame7/><main className="build-main">
    <section className="build-summary"><div><span><small>Serial #</small><strong><Link className="inventory-link" to={'/inventory/'+serial} state={{from:location.pathname+location.search}}>{displaySerial(serial)} ↗</Link></strong></span></div>
      <div><span><small>Manufacturer</small><strong>{company?.name??item.manufacturer}</strong></span></div><div><span><small>Store</small><strong>{item.store}</strong></span></div></section>
    <header className="details-title"><h1>Build Steps</h1><div className="details-actions">
      <Btn type="button" className="worksheet-button" icon={<Printer size={16}/>}>Builder Worksheet</Btn>
      <Btn type="button" variant="primary" icon={<PackageCheck size={16}/>}>Move to In-Stock</Btn></div></header>
    <div className="step-workspace"><div className="workflow-rail"><div className="build-template-control"><label htmlFor="build-template">Build template</label><Select id="build-template" value={templateChoice} disabled={!!draft||build.inStock||!templates.length} onChange={e=>setChoice(e.target.value)}>
      <option value="" disabled hidden>{build.sourceTemplate||'Custom workflow'}</option>{templates.map(t=><option key={t.id} value={t.id} disabled={t.active===false}>{t.name}{t.active===false?' (inactive)':''}</option>)}</Select>
      {choice&&preview&&<div className="template-change-preview"><ol>{preview.steps.map(s=><li key={s.id}>{s.name}</li>)}</ol>{removed.length>0&&<p>Unstarted steps to remove: {removed.map(s=>s.name).join(', ')}</p>}
        <div className="config-actions"><Btn size="sm" onClick={()=>{setBuild(preview);setChoice('');navigate(preview.steps.find(s=>s.id===step?.id)?.id??preview.steps[0].id);setNotice('Template applied')}}>Apply</Btn><Btn size="sm" variant="outline" onClick={()=>setChoice('')}>Cancel</Btn></div></div>}</div>
      <Sidebar steps={visibleSteps} active={visibleStep?.id??''} onRemove={removeStep} suspended={!!draft} onAdd={()=>{setChoice('');setDraft(newStep(crypto.randomUUID(),''))}} select={id=>navigate(id)} change={steps=>setBuild(prev=>({...prev,steps}))}/></div>
      {!visibleStep?<section className="build-card"><h2>No build steps</h2><p>Use Add Step in edit mode to add the first step.</p></section>:<section className="build-card"><header className="detail-step-head"><h2 className={'step-editor-title'+(visibleStep.completed?' is-complete':'')}><span className="tracker-circle">{visibleSteps.findIndex(s=>s.id===visibleStep.id)+1}</span>{visibleStep.name||'New Step'}</h2>{!draft&&<div className="step-meta">
        {step.completed&&<time dateTime={step.completed}>{stepTime(step.completed)}</time>}
        <span className={'step-pill'+(step.completed?' complete':'')}>{step.completed?'Completed':'Incomplete'}</span>
        {step.completed&&<Btn variant="outline" size="sm" icon={<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 6v3l4-4-4-4v3a8 8 0 0 0-6.93 12l1.46-1.46A6 6 0 0 1 12 6Zm6.93 2-1.46 1.46A6 6 0 0 1 12 18v-3l-4 4 4 4v-3a8 8 0 0 0 6.93-12Z"/></svg>} onClick={()=>{if(window.confirm('Revert '+step.name+' to Incomplete? This clears its completion date and name.')){update({completed:'',by:''});setNotice('Step reopened')}}}>Revert</Btn>}</div>}</header>
      {draft?<form className="detail-fields" onSubmit={e=>{
        e.preventDefault()
        if(!draft.name.trim())return
        setBuild(prev=>({...prev,steps:visibleSteps.map(s=>s.id===draft.id?{...draft,name:draft.name.trim()}:s)}))
        setDraft(null)
        navigate(draft.id)
        setNotice('Step added')
      }}>
        <label className="full-width">Step Name<Input autoFocus required placeholder="Enter step name" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
        <label className="full-width">Description<Textarea rows={3} value={draft.description??''} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
        <div className="full-width build-end"><Btn type="button" variant="outline" onClick={()=>setDraft(null)}>Cancel</Btn><Btn disabled={!draft.name.trim()}>Save Step</Btn></div>
      </form>:<>{step.description&&<p className="step-description">{step.description}</p>}
      <form key={step.id+'-'+step.completed} className="detail-fields" onSubmit={save}>
        {step.id==='approval'?<><label>Due On<Input type="date" name="due" defaultValue={build.due}/></label>
          <label>Approved by<Input disabled value={step.completed&&step.by?step.by:user}/></label></>:
        step.id==='builder'?<label>Builder<Select key={selectedBuilder} name="builder" defaultValue={selectedBuilder} required><option disabled value="">Select a builder…</option>{build.builder&&!builders.some(b=>b.id===selectedBuilder)&&<option value={selectedBuilder}>{build.builder} (previous assignment)</option>}{builders.map(b=><option key={b.id} value={b.id}>{b.first} {b.last}{b.abbreviation?' · '+b.abbreviation:''}</option>)}</Select></label>:
        step.id==='inspection'?<><label>Builder<Input readOnly value={build.builder||'Unassigned'}/></label>
          <label>Inspected by<Input name="by" required pattern=".*\S.*" defaultValue={step.by} disabled={!!step.completed}/></label><Inspection rows={rows} locked={!!step.completed} onChange={findings=>update({findings})}/></>:
        <div className="full-width serial-fields"><label>Scheduled For<Input type="datetime-local" name="scheduled" required={step.id==='serial'} defaultValue={step.scheduled}/></label>
          <label>Completed On<Input type="datetime-local" name="completed" required={step.id==='serial'} defaultValue={step.completed}/></label>
          <label>Completed By<Input name="by" required={step.id==='serial'} pattern={step.id==='serial'?'.*\\S.*':undefined} defaultValue={step.by}/></label></div>}
        {!['builder','inspection'].includes(step.id)&&<label className="full-width">Notes<Textarea rows={3} name="note" defaultValue={step.note}/></label>}
        <div className="full-width build-end">{step.id==='inspection'&&pending&&!step.completed&&<small>Review each item to complete inspection.</small>}{(step.id!=='inspection'||!step.completed)&&<Btn disabled={step.id==='inspection'&&pending}>{step.id==='approval'?(step.completed?'Save changes':'Approve Build'):step.id==='builder'?'Assign Builder':step.id==='inspection'?(step.completed?'Save changes':'Complete inspection'):'Save'}</Btn>}</div>
      </form></>}</section>}</div>{notice&&<div className="build-toast" role="status">{notice}</div>}</main></div>
}
