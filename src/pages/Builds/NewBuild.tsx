import {useCrew} from './workflow'
import {useState} from 'react'
import {Navigate,Link,useNavigate,useSearchParams} from 'react-router'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Input,Select} from '../../imports/DeliveriesContract/ui'
import {productLines,matchingTemplates,preferredTemplate,buildKey,instantiate,inventoryItem,useManufacturers} from './settings'
import './builds.css'
export default function NewBuild(){
  const [params]=useSearchParams()
  const navigate=useNavigate()
  const list=useManufacturers()
  const [companyId,setCompanyId]=useState(params.get('manufacturer')??list[0].id)
  const company=list.find(m=>m.id===companyId)??list[0]
  const [line,setLine]=useState('')
  const [templateId,setTemplate]=useState('')
  const [error,setError]=useState('')
  const catalog=line?matchingTemplates(company,line):[]
  const template=catalog.find(t=>t.id===templateId)??preferredTemplate(catalog,line,company.defaultId)
  const crew=useCrew()
  if(crew)return <Navigate replace to="/builds"/>
  return <div className="build-page"><Frame7/><main className="build-main config"><nav className="config-path"><Link to="/builds">Builds</Link><span>/</span>New build</nav>
    <header className="details-title"><h1>Create stock build</h1></header><form className="build-card new-build" onSubmit={e=>{
      e.preventDefault();const data=new FormData(e.currentTarget);const serial=String(data.get('serial')).trim();const store=String(data.get('store')).trim()
      if(!serial||!store||!template)return
      if(inventoryItem(serial)){setError('A build with this serial number already exists.');return}
      localStorage.setItem(buildKey(serial),JSON.stringify({...instantiate(company,template,store),productLine:line,kind:"stock"}))
      navigate('/builds?'+new URLSearchParams({build:serial,tab:template.steps[0].id}))
    }}><div className="detail-fields"><label>Manufacturer<Select value={company.id} onChange={e=>{const next=list.find(m=>m.id===e.target.value)!;setCompanyId(next.id);setTemplate('')}}>{list.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</Select></label>
      <label>Store<Input key={company.id} required pattern=".*\S.*" name="store"/></label>
      <label>Serial number<Input name="serial" required pattern="[a-zA-Z0-9_\-]+" title="Use letters, numbers, underscores or hyphens"/></label>
      <label>Product line<Select required value={line} onChange={e=>{setLine(e.target.value);setTemplate('')}}><option value="" disabled>Select product line</option>{productLines.map(p=><option key={p}>{p}</option>)}</Select></label>
      <label>Build template<Select required disabled={!catalog.length} value={template?.id??''} onChange={e=>setTemplate(e.target.value)}><option value="" disabled>{line&&!catalog.length?'No matching templates':'Select template'}</option>{catalog.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</Select></label></div>
      <h3>Build steps</h3><ol className="template-preview">{template?.steps.map(s=><li key={s.id}>{s.name}</li>)}</ol>
      {error&&<p role="alert">{error}</p>}<div className="build-end"><Btn disabled={!template}>Create build</Btn></div></form></main></div>
}
