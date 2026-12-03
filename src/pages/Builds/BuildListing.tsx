import ProductionList from './ProductionList'
import {useState} from 'react'
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Input} from '../../imports/DeliveriesContract/ui'
import {directoryIds,displaySerial,readBuild} from './buildDirectory'
import {inventoryItem,useManufacturers,buildCompany,resolveAssignment} from './settings'
import {assigned,nextWork,phase,today,useCrew} from './workflow'

export default function BuildListing(){
  const crew=useCrew(), companies=useManufacturers(), navigate=useNavigate()
  const [params,setParams]=useSearchParams()
  const report=useLocation().pathname==='/reports/production'&&!crew
  const tabs=crew?['Today','All assigned']:['Backlog','In production','Blocked','Waiting for QC','Finished','Rejected']
  const requested=params.get('queue')
  const tab=requested==='production'?'In production':tabs.find(t=>t===requested)??tabs[0]
  const [query,setQuery]=useState(''),[page,setPage]=useState(1),[search,setSearch]=useState(false)
  const data=directoryIds().flatMap(id=>{
    const item=inventoryItem(id)
    if(!item)return []
    const saved=readBuild(id), build=resolveAssignment(saved,buildCompany(companies,saved,item.manufacturer))
    return [{id,item,build,status:phase(build)}]
  })
  const rows=data.filter(({id,item,build,status})=>{
    if(![displaySerial(id),item.store,build.builder,status,build.note].join(' ').toLowerCase().includes(query.toLowerCase()))return false
    if(crew)return assigned(build)&&!['Rejected','In stock','QC passed'].includes(status)&&(tab==='All assigned'||build.scheduledDay===today())
    return tab==='Backlog'?['Requested','Awaiting schedule'].includes(status):tab==='Finished'?['QC passed','In stock'].includes(status):status===tab
  }).sort((a,b)=>(a.build.scheduledDay||'9999').localeCompare(b.build.scheduledDay||'9999'))
  const pages=Math.max(1,Math.ceil(rows.length/5)), active=Math.min(page,pages)
  const dealers=[...new Set(data.filter(r=>r.build.kind!=='stock').map(r=>r.item.store))]
  const overdue=data.filter(r=>r.build.due&&r.build.due<today()&&!['Rejected','QC passed','In stock'].includes(r.status))
  if(!report)return <ProductionList/>
  return <div className="build-page"><Frame7/><main className="admin-list-page">
    {report?<section className="role-report"><Link to="/builds">← Builds</Link><h1>Production report</h1><h2>Builds by status</h2><dl>{[...new Set(data.map(r=>r.status))].map(s=><div key={s}><dt>{s}</dt><dd>{data.filter(r=>r.status===s).length}</dd></div>)}</dl><h2>Past promised date ({overdue.length})</h2>{overdue.length?overdue.map(r=><p key={r.id}><Link to={'/builds?build='+encodeURIComponent(r.id)}>{displaySerial(r.id)}</Link> · {r.build.due}</p>):<p>No overdue builds.</p>}
    <h2>Dealer orders</h2><table className="admin-table"><thead><tr><th>Dealer</th><th>Requested</th><th>Completed (QC passed)</th></tr></thead><tbody>{dealers.map(d=>{const orders=data.filter(r=>r.item.store===d&&r.build.kind!=='stock');return <tr key={d}><td>{d}</td><td>{orders.length}</td><td>{orders.filter(r=>['QC passed','In stock'].includes(r.status)).length}</td></tr>})}</tbody></table></section>:<>
    <nav className="admin-subtabs" aria-label="Build queues">{tabs.map(t=><button key={t} aria-current={t===tab?'page':undefined} onClick={()=>{setParams({queue:t});setPage(1)}}>{t}</button>)}</nav>
    <section className="role-list"><header><h1>{crew?'My crew’s builds':'Production builds'} <small>{rows.length}</small></h1><div>{!crew&&<><Link to="/reports/production">Production report</Link><Btn onClick={()=>navigate('/builds/new')}>Start stock build</Btn></>}<Btn variant="outline" onClick={()=>{setSearch(!search);setQuery('')}}>Search</Btn></div></header>
    {search&&<Input aria-label="Search builds" placeholder="Search builds" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/>}
    <div className="role-scroll"><table className="admin-table"><thead><tr>{['Serial number','Scheduled for','Current step','Status',crew?'Store':'Crew','Promised date'].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{rows.slice((active-1)*5,active*5).map(({id,item,build,status})=>{
      const link='/builds?build='+encodeURIComponent(id)
      return <tr key={id} onClick={()=>navigate(link)}><td><Link to={link}>{displaySerial(id)}</Link></td><td>{build.scheduledDay||'Unscheduled'}</td><td>{status==='Requested'?'Approve Build':nextWork(build)?.name??'Inspection'}</td><td>{status}</td><td>{crew?item.store:build.builder||'Unassigned'}</td><td>{build.due||'—'}</td></tr>})}</tbody></table></div>
    {!rows.length&&<p>No builds in this queue.</p>}{pages>1&&<footer><button disabled={active===1} onClick={()=>setPage(active-1)}>Previous</button> {active} / {pages} <button disabled={active===pages} onClick={()=>setPage(active+1)}>Next</button></footer>}</section></>}
  </main></div>
}
