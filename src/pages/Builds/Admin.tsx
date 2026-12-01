import {useState,type FormEvent} from 'react'
import {Link,useSearchParams} from 'react-router'
import {Plus,Copy,Pencil,Trash2} from 'lucide-react'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Input,Select,Textarea,Icons} from '../../imports/DeliveriesContract/ui'
import {readManufacturers,saveManufacturer,manufacturer,type Manufacturer,type Builder,type Template} from './settings'
import type {InspectionItem} from './model'
import TemplateEditor from './TemplateEditor'
import ManufacturerDetails, {ManufacturerNav} from './ManufacturerDetails'
import './builds.css'

export default function Admin(){
  const [params,setParams]=useSearchParams()
  const [list,setList]=useState(readManufacturers)
  const [adding,setAdding]=useState(false)
  const [name,setName]=useState('')
  const [message,setMessage]=useState('')
  const [searchOpen,setSearchOpen]=useState(false)
  const [query,setQuery]=useState('')
  const activeArea=params.get('area')||'manufacturers'
  const company=list.find(m=>m.id===params.get('manufacturer'))
  const tab=params.get('section')||'details'
  function go(id?:string,section='details'){
    setMessage('')
    setParams(id?{manufacturer:id,section}:{})
  }
  function save(m:Manufacturer){saveManufacturer(m);setList(readManufacturers());setMessage('Changes saved')}
  return <div className="build-page"><Frame7/>{!company&&<nav className="admin-subtabs" aria-label="Admin sections">
    {['Users','Companies','Manufacturers','Stores'].map(label=><button key={label} aria-current={activeArea===label.toLowerCase()?'page':undefined} onClick={()=>{setMessage('');setParams(label==='Manufacturers'?{}:{area:label.toLowerCase()})}}>{label}</button>)}
    </nav>}<main className="admin-list-page">
    {company&&activeArea==='manufacturers'&&<ManufacturerNav section={tab} open={section=>go(company.id,section)}/>}
    {activeArea!=='manufacturers'?<section className="admin-empty-section"><h1>{activeArea[0].toUpperCase()+activeArea.slice(1)}</h1><p>This section is not available in the prototype.</p></section>:!company?<><div className="py-[10px] w-full"><div className="bg-white p-[16px] rounded-[10px] flex items-center flex-wrap gap-y-4 w-full border-b border-[#e0e0e0]">
      <Btn icon={Icons.Add} onClick={()=>setAdding(true)}>Add Manufacturer</Btn>
      <div className="flex-1" />
      <Btn variant="secondary" icon={Icons.Filter} onClick={()=>setSearchOpen(!searchOpen)} aria-expanded={searchOpen}>Advanced Search</Btn>
      {searchOpen&&<div className="w-full pt-3"><label className="font-sans text-[14px] text-[#5e6578]">Manufacturer name<Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search manufacturers"/></label></div>}
      </div></div>
      {adding&&<form className="build-card config-inline" onSubmit={e=>{e.preventDefault();const value=name.trim();if(!value)return
        if(list.some(m=>m.name.toLowerCase()===value.toLowerCase())){setMessage('Manufacturer name already exists');return}
        const m=manufacturer(crypto.randomUUID(),value);save(m);setAdding(false);setName('');go(m.id)}}>
        <label>Manufacturer name<Input autoFocus required value={name} onChange={e=>setName(e.target.value)}/></label><Btn>Create manufacturer</Btn><Btn type="button" variant="outline" onClick={()=>setAdding(false)}>Cancel</Btn></form>}
      <section className="bg-white flex flex-col px-[12px] rounded-[10px] w-full">
        <div className="flex items-center justify-between flex-wrap gap-y-4 py-[16px] w-full">
          <div className="flex gap-[10px] items-center pl-[10px]"><h1 className="font-sans font-bold text-[#2b3b63] text-[32px]">Manufacturers</h1><span className="bg-[#2b3b63] min-w-[30px] px-[6px] py-[4px] rounded-[6px] font-sans font-bold text-[18px] text-center text-white">{list.filter(m=>m.name.toLowerCase().includes(query.toLowerCase())).length}</span></div>
          <div className="flex items-center gap-[10px] font-sans text-[#787e90] text-[14px]">Page 1 of 1 <button disabled className="p-[10px] opacity-50" aria-label="Previous page">❮</button><button disabled className="p-[10px] opacity-50" aria-label="Next page">❯</button></div>
        </div>
        <div className="w-full overflow-x-auto"><table className="admin-table"><thead><tr>{['Name','Owner','Direct Sales','Build Feature','3D Configurator','Last Updated','Stores','Inventory Stores'].map(label=><th key={label}>{label}</th>)}</tr></thead>
        <tbody>{list.filter(m=>m.name.toLowerCase().includes(query.toLowerCase())).map(m=><tr key={m.id} onClick={()=>go(m.id)}><td><button onClick={()=>go(m.id)}>{m.name}</button></td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>)}</tbody></table>
        {!list.some(m=>m.name.toLowerCase().includes(query.toLowerCase()))&&<div className="text-center py-12 text-[#5e6578]">No manufacturers found.</div>}</div>
      </section></>:
      tab==='details'?<ManufacturerDetails company={company} open={section=>go(company.id,section)}/>:<div className="build-main config"><Settings key={company.id+tab} m={company} tab={tab} save={save}/></div>}
    {message&&<p role="status" className="config-feedback">{message}</p>}
  </main></div>
}
function Settings({m,tab,save}:{m:Manufacturer,tab:string,save:(m:Manufacturer)=>void}){
  const [template,setTemplate]=useState<Template|null>(null)
  const [builder,setBuilder]=useState<Builder|null>(null)
  const [check,setCheck]=useState<InspectionItem|null>(null)
  if(template)return <TemplateEditor template={template} company={m} close={()=>setTemplate(null)} save={(t,items)=>{
    save({...m,checks:[...m.checks,...items],templates:m.templates.some(x=>x.id===t.id)?m.templates.map(x=>x.id===t.id?t:x):[...m.templates,t]});setTemplate(null)
  }}/>
  function saveItem(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(builder){
      const entry={...builder,first:builder.first.trim(),last:builder.last.trim(),abbreviation:builder.abbreviation.trim()}
      if(!entry.first||!entry.last)return
      save({...m,builders:[...m.builders.filter(x=>x.id!==entry.id),entry]});setBuilder(null)
    }
    if(check&&check.name.trim()){
      const entry={...check,name:check.name.trim()}
      save({...m,checks:m.checks.some(c=>c.id===entry.id)?m.checks.map(c=>c.id===entry.id?entry:c):[...m.checks,entry]});setCheck(null)
    }
  }
  const activeTemplates=m.templates.filter(t=>t.active!==false)
  function toggleTemplate(t:Template){
    const active=t.active===false
    if(!active&&activeTemplates.length===1){window.alert('Keep at least one template active.');return}
    const templates=m.templates.map(item=>item.id===t.id?{...item,active}:item)
    const defaultId=!active&&m.defaultId===t.id?templates.find(item=>item.active!==false)!.id:m.defaultId
    save({...m,templates,defaultId})
  }
  function removeTemplate(t:Template){
    if(t.active!==false&&activeTemplates.length===1){window.alert('Keep at least one template active.');return}
    if(!window.confirm('Remove '+t.name+'? Existing builds keep their steps.'))return
    const templates=m.templates.filter(item=>item.id!==t.id)
    save({...m,templates,defaultId:m.defaultId===t.id?templates.find(item=>item.active!==false)!.id:m.defaultId})
  }
  return <section className="settings-table-card">
    {tab==='templates'?<><div className="settings-heading"><div><h1>Templates</h1><span className="settings-count">{m.templates.length}</span></div><div className="config-actions"><Btn icon={<Plus size={15}/>} onClick={()=>setTemplate({...manufacturer('', '').templates[0],id:crypto.randomUUID(),name:''})}>Add Template</Btn></div></div>
      <div className="settings-scroll"><table className="admin-table settings-table templates-table"><colgroup><col/><col style={{width:"14%"}}/><col style={{width:"16%"}}/><col style={{width:205}}/></colgroup><thead><tr><th>Template Name</th><th>Steps</th><th>Active</th><th className="template-actions-head">Actions</th></tr></thead><tbody>
      {m.templates.map(t=><tr key={t.id}><td><strong>{t.name}</strong>{t.id===m.defaultId&&<span className="step-pill complete settings-default">Default</span>}</td><td>{t.steps.length}</td><td><label className="settings-switch"><input type="checkbox" role="switch" aria-label={'Active '+t.name} checked={t.active!==false} onChange={()=>toggleTemplate(t)}/><span/></label></td><td><div className="settings-actions template-actions">{t.id!==m.defaultId&&t.active!==false&&<button className="set-default" onClick={()=>save({...m,defaultId:t.id})}>Set default</button>}<button aria-label={'Duplicate '+t.name} title="Duplicate" onClick={()=>setTemplate({...structuredClone(t),active:true,id:crypto.randomUUID(),name:t.name+' copy'})}><Copy size={17}/></button><button aria-label={'Edit '+t.name} title="Edit" onClick={()=>setTemplate(t)}><Pencil size={17}/></button><button className="remove" aria-label={'Remove '+t.name} title="Remove" onClick={()=>removeTemplate(t)}><Trash2 size={17}/></button></div></td></tr>)}</tbody></table></div></>:
    tab==='builders'?<><div className="settings-heading"><div><h1>Builders</h1><span className="settings-count">{m.builders.length}</span></div><Btn icon={<Plus size={15}/>} onClick={()=>setBuilder({id:crypto.randomUUID(),first:'',last:'',abbreviation:'',active:true})}>Add Builder</Btn></div>
      <div className="settings-scroll"><table className="admin-table settings-table"><thead><tr><th>First Name</th><th>Last Name</th><th>Abbreviation</th><th>Active</th><th>Actions</th></tr></thead><tbody>
      {m.builders.map(b=><tr key={b.id}><td>{b.first}</td><td>{b.last}</td><td>{b.abbreviation||'—'}</td><td><label className="settings-switch"><input type="checkbox" role="switch" aria-label={'Active '+b.first+' '+b.last} checked={b.active} onChange={()=>save({...m,builders:m.builders.map(item=>item.id===b.id?{...item,active:!item.active}:item)})}/><span/></label></td><td><div className="settings-actions"><button onClick={()=>setBuilder({...b})}>Edit</button><button className="remove" onClick={()=>{if(window.confirm('Remove '+b.first+' '+b.last+'? Existing assignments remain on builds.'))save({...m,builders:m.builders.filter(item=>item.id!==b.id)})}}>Remove</button></div></td></tr>)}</tbody></table></div>{!m.builders.length&&<p className="settings-empty">No builders added yet.</p>}</>:
    <><Link className="qa-text" to={'/admin?manufacturer='+m.id+'&section=templates'}>Back to Build Steps</Link><div className="settings-heading"><div><h1>Inspection Items</h1><span className="settings-count">{m.checks.length}</span></div><Btn icon={<Plus size={15}/>} onClick={()=>setCheck({id:crypto.randomUUID(),name:'',maxPoints:0})}>Add Item</Btn></div>
      <p className="settings-hint">Manufacturer inspection items can be selected in each build template.</p><div className="settings-scroll"><table className="admin-table settings-table"><thead><tr><th>Description</th><th>Maximum Score</th><th>Actions</th></tr></thead><tbody>
      {m.checks.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.maxPoints||'—'}</td><td><div className="settings-actions"><button onClick={()=>setCheck({...c})}>Edit</button><button className="remove" onClick={()=>{if(window.confirm('Remove this item from the manufacturer and its templates? Existing builds keep their checklist.'))save({...m,checks:m.checks.filter(item=>item.id!==c.id),templates:m.templates.map(t=>({...t,checks:t.checks.filter(id=>id!==c.id)}))})}}>Remove</button></div></td></tr>)}</tbody></table></div></>}
    {(builder||check)&&<form className="config-editor" onSubmit={saveItem}><h3>{builder?'Builder details':'Inspection item'}</h3>
      {builder?<><label>First name<Input autoFocus required pattern=".*\S.*" value={builder.first} onChange={e=>setBuilder({...builder,first:e.target.value})}/></label>
        <label>Last name<Input required pattern=".*\S.*" value={builder.last} onChange={e=>setBuilder({...builder,last:e.target.value})}/></label>
        <label>Abbreviation<Input value={builder.abbreviation} onChange={e=>setBuilder({...builder,abbreviation:e.target.value})}/></label>
        <label>Availability<Select value={builder.active?'active':'inactive'} onChange={e=>setBuilder({...builder,active:e.target.value==='active'})}><option value="active">Available for assignment</option><option value="inactive">Inactive</option></Select></label></>:
      check&&<><label>Description<Input autoFocus required pattern=".*\S.*" value={check.name} onChange={e=>setCheck({...check,name:e.target.value})}/></label>
        <label>Maximum score<Input type="number" min={0} step={1} required name="maxPoints" key={check.id} defaultValue={check.maxPoints} onChange={e=>setCheck({...check,maxPoints:e.target.valueAsNumber})}/><small>Use 0 for counts only. Inspectors can record any number of defects.</small></label>
        {check.maxPoints>0&&<label>Scoring guide (optional)<Textarea rows={2} value={check.scoringGuide??''} placeholder="Describe what each score means in your shop" onChange={e=>setCheck({...check,scoringGuide:e.target.value})}/></label>}</>}
      <div className="config-actions">{check&&m.checks.some(c=>c.id===check.id)&&<Btn type="button" variant="danger" onClick={()=>{
        if(!window.confirm('Remove this item from the manufacturer and its templates? Existing builds keep their checklist.'))return
        save({...m,checks:m.checks.filter(c=>c.id!==check.id),templates:m.templates.map(t=>({...t,checks:t.checks.filter(id=>id!==check.id)}))});setCheck(null)
      }}>Remove item</Btn>}<Btn type="button" variant="outline" onClick={()=>{setBuilder(null);setCheck(null)}}>Cancel</Btn><Btn>Save</Btn></div></form>}
  </section>
}
