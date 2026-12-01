import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { Btn, Input, Textarea } from '../../imports/DeliveriesContract/ui'
import { stepTime, newStep, type Step } from './model'

type Props = { steps: Step[], change: (steps: Step[]) => void }

export function StepStatus({ steps, change, open }: Props & {open:(id:string)=>void}) {
  const update = (id: string, patch: Partial<Step>) => change(steps.map(s => s.id === id ? { ...s, ...patch } : s))
  return <section className="build-card wide">
    <header><div><h2>Build Step Status</h2><small>Step notes are saved automatically and included on the builder worksheet.</small></div></header>
    <div className="build-table-scroll"><table className="step-status-table"><thead><tr>{['Build step','Scheduled for','Completed on','Completed by','Worksheet notes'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{steps.map((s,i) => <tr key={s.id}>
        <td><button className="inventory-link" onClick={()=>open(s.id)}>{i+1}. {s.name}</button><small className={s.completed?'tracker-complete':''}>{s.completed?'✓ Completed':'Incomplete'}</small></td>
        <td>{s.scheduled ? stepTime(s.scheduled) : 'Not scheduled'}</td>
        <td>{s.completed ? <>{stepTime(s.completed)}<button className="reopen-step" onClick={() => {if(window.confirm('Reopen '+s.name+'? This clears its completion date and completed-by entry.')) update(s.id,{completed:'',by:''})}}>Reopen step</button></> : '—'}</td>
        <td>{s.completed ? s.by || 'Unknown' : '—'}</td>
        <td><Textarea aria-label={'Notes for '+ s.name} rows={2} value={s.note} placeholder="Add a note…" onChange={e=>update(s.id,{note:e.target.value})}/></td>
      </tr>)}</tbody></table></div>
  </section>
}

export function ManageSteps({ steps, change }: Props) {
  const [editing, setEditing] = useState('')
  const [name, setName] = useState('')
  const [notify, setNotify] = useState(false)
  const [kind,setKind]=useState('standard')
  const [items,setItems]=useState('')
  const names=items.split('\n').map(v=>v.trim()).filter(Boolean)
  const edit = (s?: Step) => { setKind(s?.checklist?'checklist':'standard');setItems(s?.checklist?.map(v=>v.name).join('\n') || ''); setEditing(s?.id || ''); setName(s?.name || ''); setNotify(s?.notify || false) }
  const move = (i:number, delta:number) => {
    const next = [...steps]
    const target = i + delta
    if (target < 1 || target >= next.length) return
    ;[next[i],next[target]] = [next[target],next[i]]
    change(next)
  }
  return <section className="build-card wide"><header><h2>Manage Build Steps</h2></header><div className="build-manage">
    <ol aria-label="Step order">{steps.map((s,i) => <li key={s.id} className={editing===s.id ? "editing-step" : ""}><div className="sort">{i>0 && <>
      <button aria-label={'Move '+s.name+' up'} disabled={i===1} onClick={() => move(i,-1)}><ArrowUp size={14}/></button>
      <button aria-label={'Move '+s.name+' down'} disabled={i===steps.length-1} onClick={() => move(i,1)}><ArrowDown size={14}/></button></>}</div>
      <span>{i+1}</span><b>{s.name}</b><span className={'step-pill '+(s.completed?'complete':'')}>{s.completed?'Complete':'Incomplete'}</span>
      <div className="build-row">{s.id!=='serial' && <button aria-label={'Edit '+s.name} onClick={() => edit(s)}><Pencil size={16}/></button>}
      {!['serial','approval'].includes(s.id) && <button aria-label={'Delete '+s.name} onClick={() => {if(!window.confirm('Remove '+s.name+' from this build? Its notes and completion details will be removed.' + (['builder','inspection'].includes(s.id) ? ' Its detail tab will also be removed.' : ''))) return; change(steps.filter(x=>x.id!==s.id)); if(editing===s.id) edit()}}><Trash2 size={16}/></button>}</div>
    </li>)}</ol>
    <form onSubmit={e=>{e.preventDefault(); if(!name.trim()) return
      const checklist=kind==='checklist'?names.map(n=>({name:n,done:steps.find(s=>s.id===editing)?.checklist?.find(v=>v.name===n)?.done || false})):undefined
      change(editing ? steps.map(s=>s.id===editing?{...s,name:name.trim(),notify,checklist}:s) : [...steps,{...newStep(crypto.randomUUID(),name.trim()),notify,checklist}]); edit()
    }}>
      <h3>{editing ? "Edit step · "+steps.find(s=>s.id===editing)?.name : "Add build step"}</h3>
      <label>Step name<Input required value={name} onChange={e=>setName(e.target.value)}/></label>
      {(!editing || !['builder','inspection','serial','approval'].includes(editing)) && <><label>Step type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="standard">Standard step</option><option value="checklist">Checklist</option></select></label>
      {kind==='checklist' && <label>Checklist items · one per line<Textarea rows={3} value={items} onChange={e=>setItems(e.target.value)} placeholder={'Check door latch\nInspect roof flashing'}/></label>}
      <div className="step-preview"><small>Step preview</small><strong>{name || 'New step'}</strong>{kind==='checklist' && names.map((n,i)=><div key={i}>□ {n}</div>)}<small>Scheduled for · Completed on · Completed by</small></div></>}
      <label className="check"><input type="checkbox" checked={notify} onChange={e=>setNotify(e.target.checked)}/> Notify customer upon completion of this step?</label>
      <div className="build-end">{editing && <Btn type="button" variant="outline" onClick={()=>edit()}>Cancel</Btn>}<Btn disabled={!name.trim() || (kind==="checklist" && (!names.length || new Set(names).size!==names.length))}>{editing ? 'Save changes' : 'Add step'}</Btn></div>
    </form>
  </div></section>
}
