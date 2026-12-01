import {useState} from 'react'
import {ChevronDown, Pencil, Check, X} from 'lucide-react'
import type {Manufacturer} from './settings'

export default function ManufacturerDetails({company,open}:{company:Manufacturer,open:(section:string)=>void}){
  const fields=[
    ['Manufacturer Name',company.name],['3D Configurator URL','No information provided.'],
    ['Address','2403 Massanetta Springs Road'],['Address 2','No information provided.'],
    ['City','Harrisonburg'],['State','Virginia'],['Zip','22801'],
    ['Phone Number','02143952652'],['Fax Number','No information provided.'],['Customer Service Email','No information provided.'],
    ['Quote Expiration','14 Day(s)'],['Inv Wholesale Discount','No information provided.'],['External ID','No information provided.'],
  ]
  const settings=[['Owner Manufacturer',company.name],['Enable Build Feature',true],['Allow Custom Serial Numbers',false],['Enable 3D Configurator',false],['Enable Build Feature Preview',true],['Hide Material Selection?',false]] as const
  return <>
    <div className="manufacturer-title"><h1>{company.name}</h1></div>
    <div className="manufacturer-grid">
      <section className="manufacturer-card manufacturer-settings"><header><h2>Settings</h2><Pencil size={17} aria-hidden="true"/></header>
        {settings.map(([label,value])=><div className="manufacturer-setting" key={label}><span>{label}</span>{typeof value==='boolean'?(value?<Check size={17} color="#26965b" aria-label="Enabled"/>:<X size={17} color="#db4d4d" aria-label="Disabled"/>):<span>{value}</span>}</div>)}</section>
      <div className="manufacturer-content"><section className="manufacturer-card"><header><h2>Manufacturer Details</h2><Pencil size={17} aria-hidden="true"/></header>
        <dl className="manufacturer-fields">{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
        <section className="manufacturer-card"><header><h2>Owner Company Information</h2></header><dl className="manufacturer-owner">{[['Address','2 MASSANETTA SPRINGS ROAD'],['Address 2','No information provided.'],['City, State, Zip','Harrisonburg, Virginia 22801'],['Phone, Fax, Email','No information provided.']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>
        <section className="manufacturer-card"><header><h2>Cash Sale Image</h2></header><p className="manufacturer-placeholder">No image provided.</p></section>
      </div>
    </div>
  </>
}

export function ManufacturerNav({section,open}:{section:string,open:(section:string)=>void}){
  const [menu,setMenu]=useState(false)
  return <div className="manufacturer-nav">
      <span className="manufacturer-chip">Relationships <ChevronDown size={14}/></span>
      <div className="manufacturer-dropdown"><button className={"manufacturer-chip"+(section!=="details"?" active":"")} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{section==='details'?'Builds':({'templates':'Build Steps','builders':'Builders','inspections':'Build Steps'}[section]||'Builds')} <ChevronDown size={14}/></button>
        {menu&&<div className="manufacturer-menu">{[['Build Steps','templates'],['Builders','builders']].map(([label,value])=><button key={value} onClick={()=>{setMenu(false);open(value)}} aria-current={section===value?"page":undefined}>{label}{section===value?" ✓":""}</button>)}</div>}
      </div>
      <span className="manufacturer-chip">Product Options <ChevronDown size={14}/></span>
    </div>
}
