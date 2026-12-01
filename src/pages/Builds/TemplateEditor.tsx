import {useState} from 'react'
import {ArrowLeft,Pencil,X} from 'lucide-react'
import {Btn,Input,Textarea,Select} from '../../imports/DeliveriesContract/ui'
import {initialBuild,newStep,type InspectionItem} from './model'
import type {Manufacturer,Template} from './settings'
import Sidebar from './Sidebar'

export default function TemplateEditor({template,company,save,close}:{template:Template,company:Manufacturer,save:(t:Template,items:InspectionItem[])=>void,close:()=>void}){
  const [draft,setDraft]=useState(()=>structuredClone(template))
  const [items,setItems]=useState(()=>company.checks.filter(c=>!template.hiddenChecks?.includes(c.id)))
  const [finishedItems,setFinishedItems]=useState<string[]>(()=>items.map(c=>c.id))
  const [selected,setSelected]=useState(template.steps[0].id)
  const [error,setError]=useState('')
  const step=draft.steps.find(s=>s.id===selected) ?? draft.steps[0]
  function addStep(){
    const added={id:crypto.randomUUID(),name:'',notify:false}
    const steps=[...draft.steps]
    const inspection=steps.findIndex(s=>s.id==='inspection')
    steps.splice(inspection<0?steps.length:inspection,0,added)
    setDraft({...draft,steps})
    setSelected(added.id)
    setError('')
  }
  const isNew=!company.templates.some(item=>item.id===template.id)
  function updateStep(patch:Partial<typeof step>){
    setDraft({...draft,steps:draft.steps.map(s=>s.id===step.id?{...s,...patch}:s)})
  }
  function toggleItem(id:string,checked:boolean){
    setDraft(prev=>({...prev,checks:checked?[...prev.checks,id]:prev.checks.filter(key=>key!==id)}))
  }
  function addItem(){
    const id=crypto.randomUUID()
    setItems(items=>[...items,{id,name:'',maxPoints:0}])
    toggleItem(id,true)
  }
  function renderItem(item:InspectionItem){
    return <div className="draft-check" key={item.id}>
                <input id={'check-'+item.id} type="checkbox" aria-label={'Include '+(item.name||'new inspection item')} checked={draft.checks.includes(item.id)} onChange={e=>toggleItem(item.id,e.target.checked)}/>
                {finishedItems.includes(item.id)
                  ? <><label className="finished-check-name" htmlFor={'check-'+item.id}>{item.name}</label><button type="button" className="remove-draft-check" aria-label={'Edit '+item.name} title="Edit item name" onClick={()=>setFinishedItems(ids=>ids.filter(id=>id!==item.id))}><Pencil size={15}/></button></>
                  : <><label className="template-field"><Input aria-label="Item name" autoFocus placeholder="e.g. Check door alignment" value={item.name}
                      onChange={e=>setItems(items=>items.map(v=>v.id===item.id?{...v,name:e.target.value}:v))}
                      onKeyDown={e=>{if(e.key==='Enter'&&item.name.trim()){e.preventDefault();setFinishedItems(ids=>[...ids,item.id])}}}/></label>
                    <Btn size="sm" variant="outline" disabled={!item.name.trim()} onClick={()=>setFinishedItems(ids=>[...ids,item.id])}>Done</Btn></>}
                <button className="remove-draft-check" type="button" title="Remove item" aria-label={'Remove '+(item.name||'new inspection item')} onClick={()=>{setItems(items=>items.filter(v=>v.id!==item.id));setDraft(prev=>({...prev,checks:prev.checks.filter(id=>id!==item.id),hiddenChecks:[...(prev.hiddenChecks??[]),item.id]}))}}><X size={16}/></button>
              </div>
  }
  function submit(){
    const name=draft.name.trim()
    const unnamed=draft.steps.find(s=>!s.name.trim())
    if(unnamed)setSelected(unnamed.id)
    if(!name||unnamed){setError('Enter a name for the template and each step.');return}
    if(company.templates.some(t=>t.id!==draft.id&&t.name.toLowerCase()===name.toLowerCase())){setError('Choose a different template name.');return}
    const hasInspection=draft.steps.some(s=>s.id==='inspection')
    const changes=hasInspection?items.filter(item=>company.checks.find(c=>c.id===item.id)?.name!==item.name.trim()):[]
    if(hasInspection&&items.some(item=>!item.name.trim())){
      setSelected('inspection')
      setError('Enter a name for each inspection item or remove the empty item.')
      return
    }
    const replacements=new Map<string,string>()
    const hidden=new Set(draft.hiddenChecks)
    const additions=changes.map(item=>{
      const id=company.checks.some(c=>c.id===item.id)?crypto.randomUUID():item.id
      if(id!==item.id){replacements.set(item.id,id);hidden.add(item.id)}
      return {...item,id,name:item.name.trim()}
    })
    save({...draft,name,hiddenChecks:[...hidden],checks:hasInspection?draft.checks.map(id=>replacements.get(id)??id):[],steps:draft.steps.map(s=>({...s,name:s.name.trim()}))},additions)
  }
  return <div className="template-editor">
    <div className="template-editor-header">
      <div><button className="template-back" aria-label="Back to templates" onClick={close}><ArrowLeft size={18}/></button><h1>{isNew?'New Template':'Edit Template'}</h1></div>
      <div><Btn variant="outline" onClick={close}>Cancel</Btn><Btn onClick={submit}>Save Template</Btn></div>
    </div>
    <section className="template-editor-card">
      <header>Build Template</header>
      <div className="template-editor-body">
        <label className="template-field">Template Name<Input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
        <div className="template-editor-columns">
          <Sidebar template steps={draft.steps.map(s=>({...newStep(s.id,s.name),...s}))} active={step.id} select={setSelected} onAdd={addStep}
            change={steps=>setDraft({...draft,steps:steps.map(s=>({id:s.id,name:s.name,notify:s.notify,description:s.description,conditional:s.conditional}))})}/>
          <div className="template-step-fields" key={step.id}>
            <h2 className="step-editor-title"><span className="tracker-circle">{draft.steps.indexOf(step)+1}</span>{step.name||'New Step'}</h2>
            {!initialBuild.steps.some(s=>s.id===step.id)&&initialBuild.steps.some(s=>!draft.steps.some(v=>v.id===s.id))&&<label className="template-field">Step Type<Select value="custom" onChange={e=>{
              const builtin=initialBuild.steps.find(s=>s.id===e.target.value)
              if(builtin){updateStep({id:builtin.id,name:builtin.name});setSelected(builtin.id)}
            }}><option value="custom">Custom step</option>{initialBuild.steps.filter(s=>!draft.steps.some(v=>v.id===s.id)).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</Select></label>}
            <label className="template-field">Step Name<Input autoFocus={!step.name} placeholder="Enter step name" value={step.name} onChange={e=>updateStep({name:e.target.value})}/></label>
            <label className="template-field">Description<Textarea rows={3} value={step.description??''} onChange={e=>updateStep({description:e.target.value})}/></label>
            {step.id==='inspection'&&<fieldset className="template-checklist"><legend>Inspection items</legend>{items.map(renderItem)}
              <Btn size="sm" variant="outline" onClick={addItem}>Add checklist item</Btn>
            </fieldset>}
            <div className="template-toggle-row"><div><strong>Conditional Build Step</strong></div>
              <label className="settings-switch"><input type="checkbox" role="switch" aria-label="Conditional Build Step" checked={!!step.conditional} onChange={e=>updateStep({conditional:e.target.checked})}/><span/></label></div>
            <div className="template-toggle-row"><div><strong>Tell the customer when done</strong></div>
              <label className="settings-switch"><input type="checkbox" role="switch" aria-label="Tell the customer when done" checked={!!step.notify} onChange={e=>updateStep({notify:e.target.checked})}/><span/></label></div>
            {step.id!=='inspection'&&step.id!=='approval'&&<Btn variant="danger" size="sm" onClick={()=>{const steps=draft.steps.filter(s=>s.id!==step.id);setDraft({...draft,steps});setSelected(steps[0].id)}}>Remove Step</Btn>}
          </div>
        </div>
        {error&&<p role="alert" className="template-error">{error}</p>}
      </div>
    </section>
  </div>
}
