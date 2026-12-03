import {displaySerial} from './buildDirectory'
import {inventoryItem} from './settings'
import {Btn} from '../../imports/DeliveriesContract/ui'
import {buildingSheet} from './inventory'
import type {Build} from './model'
import floorPlan from './studio-floor-plan.png'

export function FloorPlan(){
  return <section className="ws-plan"><header><small>Unit #18873 · Serial # 031626-811</small><h2>Floor plan</h2><p>[NHUT] Studio · 10′ × 10′</p></header>
    <figure className="ws-drawing"><img src={floorPlan} alt="Dimensioned studio plan showing a six-panel door between two windows on the front wall, opening offsets, and D1/W1 legend."/></figure>
    <p><b>D1</b> · Standard 6-panel door, 36″ × 80″　 <b>W1</b> · Standard window, 24″ × 36″ (2)</p>
  </section>
}
export default function Worksheet({serial,build,close}:{serial:string,build:Build,close:()=>void}){
  const item=inventoryItem(serial)!
  const sheet=buildingSheet(serial,item.style)
  const studio=sheet.studio
  return <article className="build-worksheet ws-open"><div className="ws-actions"><Btn variant="outline" onClick={close}>Back to build</Btn><Btn onClick={()=>window.print()}>Print / Save PDF</Btn></div>
    <header><small>{item.manufacturer}</small><h1>Builder Worksheet</h1><strong>{studio?'Unit #18873 · ':''}Serial # {displaySerial(serial)}</strong></header>
    <div className="ws-key"><div><small>Due on</small><b>{build.due || 'Not scheduled'}</b></div><div><small>Assigned builder</small><b>{build.builder || 'Unassigned'}</b></div><div><small>Store lot</small><b>{item.store}</b></div></div>
    <div className="ws-columns"><section><h2>Building specifications</h2><dl>{[['Style',sheet.style],...sheet.specs].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
    {sheet.parts.length>0 && <section><h2>Components & finishes</h2><table><thead><tr><th>Qty</th><th>Specification</th></tr></thead><tbody>{sheet.parts.map(([q,v])=><tr key={v}><td>{q}</td><td>{v}</td></tr>)}</tbody></table></section>}</div>
    <section className="ws-construction-notes"><h2>Construction notes</h2>
      {build.steps.some(step=>step.note.trim()) ? build.steps.filter(step=>step.note.trim()).map(step=><p key={step.id}>{step.note}</p>) : <p>—</p>}
    </section>
    {studio ? <FloorPlan/>:<p>Floor plan · No drawing attached.</p>}
  </article>
}
