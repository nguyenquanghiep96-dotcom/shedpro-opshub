import {useState} from 'react'
import {ArrowLeft,BadgeCheck,Pencil,X} from 'lucide-react'
import {Btn,Input,Textarea} from '../../imports/DeliveriesContract/ui'
import {newStep,type InspectionItem} from './model'
import {assignedLines,productLines,allProducts,type Manufacturer,type Template} from './settings'
import Sidebar from './Sidebar'

export default function TemplateEditor({template,company,save,close}:{template:Template,company:Manufacturer,save:(t:Template,items:InspectionItem[])=>void,close:()=>void}){
  const [draft,setDraft]=useState(()=>structuredClone(template))
  const [items,setItems]=useState(()=>company.checks.filter(c=>template.checks.includes(c.id)&&!template.hiddenChecks?.includes(c.id)))
  const [finishedItems,setFinishedItems]=useState<string[]>(()=>items.map(c=>c.id))
  const [selected,setSelected]=useState(template.steps[0].id)
  const [linesOpen,setLinesOpen]=useState(false)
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
                {finishedItems.includes(item.id)
                  ? <span className="finished-check-name">{item.name}</span>
                  : <><label className="template-field"><Input aria-label="Item name" autoFocus placeholder="e.g. Check door alignment" value={item.name}
                      onChange={e=>setItems(items=>items.map(v=>v.id===item.id?{...v,name:e.target.value}:v))}
                      onKeyDown={e=>{if(e.key==='Enter'&&item.name.trim()){e.preventDefault();setFinishedItems(ids=>[...ids,item.id])}}}/></label>
                    </>}
                {finishedItems.includes(item.id)?<span className="point-readout">Point Value <b>{item.maxPoints??0}</b></span>:<label className="inspection-points"><span>Point Value</span><Input type="number" min={0} step={1} aria-label={'Point Value for '+(item.name||'new item')} value={item.maxPoints??0}
                  onChange={e=>{const value=e.currentTarget.valueAsNumber
                    if(!e.target.value||Number.isSafeInteger(value)&&value>=0)setItems(rows=>rows.map(row=>row.id===item.id?{...row,maxPoints:value||0}:row))
                  }}/></label>}
                {finishedItems.includes(item.id)?<button type="button" className="remove-draft-check" aria-label={'Edit '+item.name} title="Edit name and point value" onClick={()=>setFinishedItems(ids=>ids.filter(id=>id!==item.id))}><Pencil size={15}/></button>:<Btn size="sm" variant="outline" disabled={!item.name.trim()} onClick={()=>setFinishedItems(ids=>[...ids,item.id])}>Done</Btn>}
                <button className="remove-draft-check" type="button" title="Remove item" aria-label={'Remove '+(item.name||'new inspection item')} onClick={()=>{setItems(items=>items.filter(v=>v.id!==item.id));setDraft(prev=>({...prev,checks:prev.checks.filter(id=>id!==item.id),hiddenChecks:[...(prev.hiddenChecks??[]),item.id]}))}}><X size={16}/></button>
              </div>
  }
  function submit(){
    if(!assignedLines(draft).length){setError('Select at least one product line.');return}
    const name=draft.name.trim()
    const unnamed=draft.steps.find(s=>!s.name.trim())
    if(unnamed)setSelected(unnamed.id)
    if(!name||unnamed){setError('Enter a name for the template and each step.');return}
    if(company.templates.some(t=>t.id!==draft.id&&t.name.toLowerCase()===name.toLowerCase())){setError('Choose a different template name.');return}
    const hasInspection=draft.steps.some(s=>s.id==='inspection')
    const changes=hasInspection?items.filter(item=>{
      const original=company.checks.find(c=>c.id===item.id)
      return !original||original.name!==item.name.trim()||original.maxPoints!==item.maxPoints
    }):[]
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
        <div className="template-scope-row">
        <label className="template-field">Template Name<Input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
          <div className="template-field"><span id="product-lines-label">Apply to</span><div className="product-picker"
            onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setLinesOpen(false)}}
            onKeyDown={e=>{if(e.key==='Escape'){setLinesOpen(false);e.currentTarget.querySelector('button')?.focus()}}}>
            <div className="product-field">
              <button type="button" className="product-trigger" aria-labelledby="product-lines-label" aria-expanded={linesOpen} onClick={()=>setLinesOpen(!linesOpen)}/>
              {assignedLines(draft).map(line=><span className="product-chip" key={line}>{line}<button type="button" aria-label={'Remove '+line} onClick={()=>setDraft({...draft,productLines:assignedLines(draft).filter(value=>value!==line)})}><X size={13}/></button></span>)}
              {!assignedLines(draft).length&&<span className="product-placeholder">Select product lines</span>}
            </div>
            {linesOpen&&<div className="product-options">{[allProducts,...productLines].map(line=><button type="button" key={line} aria-pressed={assignedLines(draft).includes(line)} onClick={()=>{
              const included=assignedLines(draft).includes(line)
              const remaining=assignedLines(draft).filter(v=>v!==line&&v!==allProducts)
              setDraft({...draft,productLines:included?remaining:line===allProducts?[line]:[...remaining,line]})
            }}>{line}{assignedLines(draft).includes(line)&&<BadgeCheck size={19} fill="#ff7048" color="white"/>}</button>)}</div>}</div></div></div>
        <div className="template-editor-columns">
          <Sidebar template steps={draft.steps.map(s=>({...newStep(s.id,s.name),...s}))} active={step.id} select={setSelected} onAdd={addStep}
            change={steps=>setDraft({...draft,steps:steps.map(s=>({id:s.id,name:s.name,notify:s.notify,description:s.description,conditional:s.conditional}))})}/>
          <div className="template-step-fields" key={step.id}>
            <h2 className="step-editor-title"><span className="tracker-circle">{draft.steps.indexOf(step)+1}</span>{step.name||'New Step'}</h2>
            <label className="template-field">Step Name<Input autoFocus={!step.name} placeholder="Enter step name" value={step.name} onChange={e=>updateStep({name:e.target.value})}/></label>
            <label className="template-field">Description<Textarea rows={3} value={step.description??''} onChange={e=>updateStep({description:e.target.value})}/></label>
            {step.id==='inspection'&&<fieldset className="template-checklist"><legend>Inspection items</legend>{items.map(renderItem)}
              <Btn size="sm" variant="outline" onClick={addItem}>Add checklist item</Btn>
            </fieldset>}
            <div className="template-toggle-row"><div><strong>Conditional Build Step</strong></div>
              <label className="settings-switch"><input type="checkbox" role="switch" aria-label="Conditional Build Step" checked={!!step.conditional} onChange={e=>updateStep({conditional:e.target.checked})}/><span/></label></div>
            <div className="template-toggle-row"><div><strong>Tell the customer when done</strong></div>
              <label className="settings-switch"><input type="checkbox" role="switch" aria-label="Tell the customer when done" checked={!!step.notify} onChange={e=>updateStep({notify:e.target.checked})}/><span/></label></div>
            {step.id!=='inspection'&&step.id!=='approval'&&<Btn className="template-remove-step" variant="danger" size="sm" onClick={()=>{const steps=draft.steps.filter(s=>s.id!==step.id);setDraft({...draft,steps});setSelected(steps[0].id)}}>Remove Step</Btn>}
          </div>
        </div>
        {error&&<p role="alert" className="template-error">{error}</p>}
      </div>
    </section>
  </div>
}
