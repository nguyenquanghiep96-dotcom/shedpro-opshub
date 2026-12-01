import {useState} from 'react'
import {Check, Minus, Plus} from 'lucide-react'
import {Input, Textarea} from '../../imports/DeliveriesContract/ui'
import {type Finding} from './model'

export default function Inspection({rows,onChange,locked}:{rows:Finding[],onChange:(rows:Finding[])=>void,locked:boolean}){
  const reviewed=rows.filter(r=>r.result!=='pending').length
  const [notes,setNotes]=useState<string[]>([])
  function edit(id:string, patch:Partial<Finding>){
    onChange(rows.map(r=>r.id===id?{...r,...patch}:r))
  }
  return <section className="full-width inspection-items" aria-label="Inspection items">
    <div className="inspection-items-label"><strong>Inspection items</strong><small aria-live="polite">{reviewed} of {rows.length} reviewed</small></div>
    {!rows.length&&<p>No inspection items configured for this build.</p>}
    {rows.map(row=><fieldset key={row.id} disabled={locked} className="qa-item">
      <div className="qa-line"><label className="inspection-check"><input type="checkbox" aria-label={row.name} checked={row.result==='clear'} onChange={e=>edit(row.id,{result:e.target.checked?'clear':'pending',count:0,points:null})}/><strong>{row.name}</strong></label><div className="qa-options" role="group" aria-label={row.name+' result'}>
        <button type="button" aria-pressed={row.result==='na'} className="choice na" onClick={()=>edit(row.id,{result:row.result==='na'?'pending':'na',count:0,points:null})}>{row.result==='na'&&<Check size={13}/>} N/A</button></div></div>
      {row.result==='legacy'&&<small>Reviewed in previous checklist · count not recorded</small>}
      {row.result==='defects'&&<div className="qa-fields"><label>Number of defects<div className="qa-counter">
        <button type="button" aria-label={'Decrease defects for '+row.name} disabled={row.count<=1} onClick={()=>edit(row.id,{count:row.count-1})}><Minus size={14}/></button>
        <input type="number" aria-label={'Number of defects for '+row.name} min={1} step={1} required value={row.count||''} onChange={e=>{
          const value=e.currentTarget.valueAsNumber
          if(!e.target.value||Number.isSafeInteger(value)&&value>=1)edit(row.id,{count:value||0})
        }}/>
        <button type="button" aria-label={'Increase defects for '+row.name} onClick={()=>edit(row.id,{count:row.count+1})}><Plus size={14}/></button></div></label>
        {row.maxPoints>0&&<label>Score (0–{row.maxPoints}, optional)<Input type="number" min={0} max={row.maxPoints} step={1} defaultValue={row.points??''}
          onChange={e=>{const n=e.currentTarget.valueAsNumber;if(!e.target.value||Number.isInteger(n)&&n>=0&&n<=row.maxPoints)edit(row.id,{points:e.target.value===''?null:n})}}/>{row.scoringGuide&&<small>{row.scoringGuide}</small>}</label>}
        {!(row.note||notes.includes(row.id))&&<button className="qa-text" type="button" onClick={()=>setNotes([...notes,row.id])}>Add finding note</button>}</div>}
      {(row.note||notes.includes(row.id))&&<label className="qa-note">Finding note<Textarea rows={2} value={row.note} onChange={e=>edit(row.id,{note:e.target.value})}/></label>}
    </fieldset>)}
  </section>
}
