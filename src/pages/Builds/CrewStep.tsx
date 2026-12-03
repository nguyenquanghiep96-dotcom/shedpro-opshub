import {useState} from 'react'
import {Btn,Textarea} from '../../imports/DeliveriesContract/ui'
import {localTime,type Step} from './model'
export default function CrewStep({step,ready,save,close}:{close:()=>void,step:Step,ready:boolean,save:(patch:Partial<Step>)=>void}){
  const [editing,setEditing]=useState(false)
  const [note,setNote]=useState(step.note)
  if(step.completed||!ready)return <p>{step.note|| (step.completed?'Step completed.':'Waiting for the preceding work or production assignment.')}</p>
  if(!editing)return <div className="step-read"><p>Notes: {step.note||'—'}</p><Btn variant="outline" onClick={()=>setEditing(true)}>Edit</Btn></div>
  return <div className="crew-task"><label>Work notes<Textarea placeholder="Add a work note or describe what is blocking this step" value={note} onChange={e=>setNote(e.target.value)} rows={2}/></label>
    {step.blocked&&<p role="status">Blocked · {step.blocked}</p>}
    <div><Btn variant="outline" onClick={close}>Cancel</Btn><Btn variant="outline" onClick={()=>{save({note});close()}}>Save</Btn>
    {step.blocked?<Btn onClick={()=>save({blocked:'',note})}>Resume work</Btn>:<>
      <Btn variant="outline" disabled={!note.trim()} title="Describe the blocker in Work notes" onClick={()=>save({blocked:note.trim(),note})}>Block step</Btn>
      {step.started?<Btn onClick={()=>save({completed:localTime(),by:'Hiep Nguyen',note})}>Finish step</Btn>:<Btn onClick={()=>save({started:localTime(),note})}>Start step</Btn>}</>}</div></div>
}
