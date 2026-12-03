import {useState} from 'react'
import {Check,GripVertical,Pencil,Trash2,LockKeyhole} from 'lucide-react'
import {Btn} from '../../imports/DeliveriesContract/ui'
import {isRemovalLocked,type Step} from './model'
export default function Sidebar({steps,active,select,change,template=false,onAdd,onRemove,suspended=false}:{suspended?:boolean,onAdd:()=>void,onRemove?:(step:Step)=>void,template?:boolean,steps:Step[],active:string,select:(id:string)=>void,change:(steps:Step[])=>void}){
  const [edit,setEdit]=useState(template)
  const [drag,setDrag]=useState('')
  function move(id:string,to:number){
    const from=steps.findIndex(s=>s.id===id)
    if(suspended || from<0 || to<0 || to>=steps.length || from===to) return
    const next=steps.slice()
    next.splice(to,0,next.splice(from,1)[0])
    change(next)
  }
  return <aside className="step-list"><div className="aside-head"><h3>{template?'Build Steps Overview':'Step list'}</h3>{!template&&<button aria-pressed={edit} disabled={suspended} onClick={()=>setEdit(!edit)}>{edit?'Done':<><Pencil size={13}/> Edit</>}</button>}</div>
    <ol className="build-tracker">{steps.map((s,i)=><li key={s.id} draggable={edit&&!suspended} className={[drag===s.id?'dragging':'',edit&&onRemove?'managed-step':''].join(' ')}
      onDragStart={e=>{setDrag(s.id);e.dataTransfer.setData('text/plain',s.id)}} onDragEnd={()=>setDrag('')}
      onDragOver={e=>{if(edit)e.preventDefault()}} onDrop={e=>{e.preventDefault();if(edit)move(e.dataTransfer.getData('text/plain'),i);setDrag('')}}>
      <button disabled={suspended} className={'tracker-step'+(s.completed?' is-complete':'')} aria-current={s.id===active?'step':undefined} onClick={()=>select(s.id)}
        title={edit?'Drag to reorder, or use Alt + Up / Down':undefined}
        onKeyDown={e=>{if(edit&&e.altKey&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();move(s.id,i+(e.key==='ArrowUp'?-1:1))}}}>
        <span className={'tracker-circle'+(s.completed?' finished':'')}>{s.completed?<Check size={15}/>:i+1}</span>
        <span><b>{s.name||'New Step'}</b>{!template&&<small className={s.completed?'tracker-complete':''}>{s.completed?'Completed':'Incomplete'}</small>}</span>
        {edit&&<GripVertical className="grip" size={16}/>}</button>
      {edit&&onRemove&&<button type="button" className="remove-build-step" aria-label={isRemovalLocked(s)?s.name+' cannot be removed':'Remove '+s.name} title={isRemovalLocked(s)?'This step cannot be removed':'Remove step'} disabled={suspended||isRemovalLocked(s)} onClick={()=>onRemove(s)}>{isRemovalLocked(s)?<LockKeyhole size={15}/>:<Trash2 size={15}/>}</button>}</li>)}</ol>
    {edit&&<Btn className="template-add-step w-full" variant="outline" size="sm" disabled={suspended} onClick={onAdd}>Add Step</Btn>}
  </aside>
}
