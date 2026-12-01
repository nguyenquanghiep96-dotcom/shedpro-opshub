import {useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Input,Select} from '../../imports/DeliveriesContract/ui'
import {buildKey,instantiate,inventoryItem,useManufacturers} from './settings'
import './builds.css'
export default function NewBuild(){
  const [params]=useSearchParams()
  const navigate=useNavigate()
  const list=useManufacturers()
  const [companyId,setCompanyId]=useState(params.get('manufacturer')??list[0].id)
  const company=list.find(m=>m.id===companyId)??list[0]
  const [templateId,setTemplate]=useState(company.defaultId)
  const [error,setError]=useState('')
  const catalog=company.templates.filter(t=>t.steps.length)
  const templates=catalog.filter(t=>t.active!==false)
  const template=templates.find(t=>t.id===templateId)??templates.find(t=>t.id===company.defaultId)??templates[0]
  return <div className="build-page"><Frame7/><main className="build-main config"><nav className="config-path"><Link to="/builds">Builds</Link><span>/</span>New build</nav>
    <header className="details-title"><h1>Create build</h1></header><form className="build-card new-build" onSubmit={e=>{
      e.preventDefault();const data=new FormData(e.currentTarget);const serial=String(data.get('serial')).trim();const store=String(data.get('store')).trim()
      if(!serial||!store||!template)return
      if(inventoryItem(serial)){setError('A build with this serial number already exists.');return}
      localStorage.setItem(buildKey(serial),JSON.stringify(instantiate(company,template,store)))
      navigate('/builds?'+new URLSearchParams({build:serial,tab:template.steps[0].id}))
    }}><div className="detail-fields"><label>Manufacturer<Select value={company.id} onChange={e=>{const next=list.find(m=>m.id===e.target.value)!;setCompanyId(next.id);setTemplate(next.defaultId)}}>{list.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</Select></label>
      <label>Store<Input key={company.id} required pattern=".*\S.*" name="store"/></label>
      <label>Serial number<Input name="serial" required pattern="[a-zA-Z0-9_\-]+" title="Use letters, numbers, underscores or hyphens"/></label>
      {catalog.length>1?<label>Build template<Select value={template?.id??''} onChange={e=>setTemplate(e.target.value)}>{!template&&<option value="" disabled>No active template</option>}{catalog.map(t=><option key={t.id} value={t.id} disabled={t.active===false}>{t.name}{t.active===false?' (inactive)':''}{t.id===company.defaultId?' (default)':''}</option>)}</Select></label>:
        <div className="config-static"><small>Build template</small><strong>{template?.name??'No active template'}</strong></div>}</div>
      <h3>Build steps</h3><ol className="template-preview">{template?.steps.map(s=><li key={s.id}>{s.name}</li>)}</ol>
      {error&&<p role="alert">{error}</p>}<div className="build-end"><Btn disabled={!template}>Create build</Btn></div></form></main></div>
}
