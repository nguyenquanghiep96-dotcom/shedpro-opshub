import {phase} from './workflow'
import {useState} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {Btn,Icons,Input} from '../../imports/DeliveriesContract/ui'
import {directoryIds,displaySerial,readBuild,samples} from './buildDirectory'
import {inventoryItem,useManufacturers,buildCompany,resolveAssignment} from './settings'

const columns=['Serial Number','Current Step','Last Completed Step','Order Note','Dealer','Scheduled For','Customer Contacted','Builder','Base/Trim/Roof Colors']
const pageSize=5
export default function ProductionList(){
  const [params,setParams]=useSearchParams()
  const companies=useManufacturers()
  const navigate=useNavigate()
  const queues=['Build Backlog','In Production','Waiting for QC','Finished']; const queue=params.get('queue')||queues[0]
  const [open,setOpen]=useState(false)
  const [query,setQuery]=useState('')
  const [sort,setSort]=useState<null|'asc'|'desc'>(null)
  const [page,setPage]=useState(1)
  const rows=directoryIds().flatMap(id=>{
    const sample=samples.find(item=>item.id===id)

    const item=inventoryItem(id)
    if(!item)return []
    const saved=readBuild(id)
    const build=resolveAssignment(saved,buildCompany(companies,saved,item.manufacturer))
    const status=phase(build)
    const group=['QC passed','In stock'].includes(status)?queues[3]:status===queues[2]?queues[2]:['In production','Blocked'].includes(status)?queues[1]:queues[0]
    if(group!==queue)return []
    const current=build.steps.find(step=>!step.completed)
    const last=build.steps.filter(step=>step.completed&&!step.skipped).sort((a,b)=>b.completed.localeCompare(a.completed)||build.steps.indexOf(b)-build.steps.indexOf(a))[0]
    const day=build.scheduledDay||current?.scheduled.slice(0,10)||sample?.date
    const cells=[displaySerial(id),current?.name,last?.name,build.note,item.store,day?new Date(day+'T12:00').toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'numeric'}):'', '',build.builder,sample?.colors]
    return cells.join(' ').toLowerCase().includes(query.trim().toLowerCase())?[{id,cells,current}]:[]
  })
  if(sort)rows.sort((a,b)=>displaySerial(a.id).localeCompare(displaySerial(b.id),undefined,{numeric:true})*(sort==='asc'?1:-1))
  const pages=Math.max(1,Math.ceil(rows.length/pageSize))
  const activePage=Math.min(page,pages)
  return <div className="build-page"><Frame7/><nav className="admin-subtabs" aria-label="Build lists">
    {queues.map((name)=><button key={name} aria-current={queue===name?'page':undefined} onClick={()=>{setParams({queue:name});setPage(1);setQuery('')}}>{name}</button>)}
    </nav><main className="admin-list-page"><div className="py-[10px] w-full"><div className="bg-white p-[16px] rounded-[10px] flex items-center flex-wrap gap-y-4 w-full border-b border-[#e0e0e0]">
      <Btn icon={Icons.Add}>Add New</Btn><div className="flex-1"/>
      <Btn variant="secondary" icon={Icons.Filter} aria-expanded={open} onClick={()=>setOpen(!open)}>Advanced Search</Btn>
      {open&&<label className="w-full pt-3 text-[14px] text-[#5e6578]">Search builds<Input value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="Serial number, dealer, step, or order note"/></label>}
    </div></div><section className="bg-white flex flex-col px-[12px] rounded-[10px] w-full">
      <div className="flex items-center justify-between flex-wrap gap-y-4 py-[16px] w-full">
        <div className="flex gap-[10px] items-center pl-[10px]"><h1 className="font-sans font-bold text-[#2b3b63] text-[32px]">{queue===queues[0]?'Builds':queue}</h1><span className="bg-[#2b3b63] min-w-[30px] px-[6px] py-[4px] rounded-[6px] font-sans font-bold text-[18px] text-center text-white">{rows.length}</span></div>
        <div className="flex items-center gap-[10px] font-sans text-[#787e90] text-[14px]">Page {activePage} of {pages}
          <button className="p-[10px] disabled:opacity-50" disabled={activePage===1} aria-label="Previous page" onClick={()=>setPage(activePage-1)}>❮</button>
          <button className="p-[10px] disabled:opacity-50" disabled={activePage===pages} aria-label="Next page" onClick={()=>setPage(activePage+1)}>❯</button></div>
      </div><div className="w-full overflow-x-auto"><table className="admin-table build-directory"><thead><tr>
        {columns.map((column,i)=>i===0?<th key={column} aria-sort={sort==='asc'?'ascending':sort==='desc'?'descending':'none'}><button onClick={()=>{setSort(sort==='asc'?'desc':'asc');setPage(1)}}>{column} ↕</button></th>:<th key={column}>{column}</th>)}
      </tr></thead><tbody>{rows.slice((activePage-1)*pageSize,activePage*pageSize).map(({id,cells,current})=>{
        const target='/builds?'+new URLSearchParams({build:id,...(current?{tab:current.id}:{}),queue})
        return <tr key={id} onClick={()=>navigate(target)}>{cells.map((value,i)=><td key={columns[i]}>{i===0?<Link to={target} onClick={e=>e.stopPropagation()}>{value}<small className="build-model-name">{inventoryItem(id)?.style}</small></Link>:value&&(i===1||i===2)?<span className="directory-step">{value}</span>:value||'—'}</td>)}</tr>
      })}</tbody></table>{!rows.length&&<p className="text-center py-12 text-[#5e6578]">No builds found.</p>}</div>
    </section></main></div>
}
