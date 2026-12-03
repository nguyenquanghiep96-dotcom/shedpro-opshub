import {Input,Textarea} from '../../imports/DeliveriesContract/ui'
import type {Finding} from './model'

export default function Inspection({rows,onChange,locked}:{rows:Finding[],onChange:(rows:Finding[])=>void,locked:boolean}){
  function edit(id:string,patch:Partial<Finding>){
    onChange(rows.map(row=>row.id===id?{...row,...patch}:row))
  }
  const reviewed=rows.filter(row=>row.result==='clear'||row.result==='defects').length
  return <section className="full-width inspection-items" aria-label="Inspection items">
    <div className="inspection-items-label"><h3>Inspection items</h3><small aria-live="polite">{reviewed} of {rows.length} reviewed</small></div>
    {!rows.length&&<p>No inspection items configured for this build.</p>}
    {rows.map(row=>{
      const failed=row.result==='defects'
      return <fieldset className="qa-item" key={row.id} disabled={locked}>
        <div className="qa-line"><strong>{row.name}</strong><div className="qc-decisions" role="group" aria-label={row.name}>
          <button type="button" aria-pressed={row.result==='clear'} onClick={()=>edit(row.id,{result:row.result==='clear'?'pending':'clear',points:null,count:0,note:''})}>Pass</button>
          <button type="button" aria-pressed={failed} onClick={()=>edit(row.id,failed?{result:'pending',points:null,count:0,note:''}:{result:'defects',count:Math.max(1,row.count),points:row.points??0})}>Fail</button>
        </div></div>
        {failed&&<div className="qc-observation"><label>Defect score (0–{row.maxPoints})<Input type="number" min={0} max={row.maxPoints} step={1} readOnly={!row.maxPoints} value={row.points??0} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=0&&n<=row.maxPoints)edit(row.id,{points:n})}}/>{row.scoringGuide&&<small>{row.scoringGuide}</small>}</label>
          <label>Notes<Textarea rows={2} value={row.note} onChange={e=>edit(row.id,{note:e.target.value})}/></label></div>}
        {locked&&(row.result==='na'||row.result==='legacy')&&<small>Previously reviewed · {row.result==='na'?'Not applicable':'Historical checklist'}</small>}
      </fieldset>
    })}
  </section>
}
