import {displaySerial} from './buildDirectory'
import {inventoryItem} from './settings'
import {Link,useLocation,useParams} from 'react-router'
import {Frame7} from '../../imports/DeliveriesContract/DeliveriesContract'
import {roseSpecs} from './inventory'
export default function InventoryDetails(){
  const {serial}=useParams()
  const location=useLocation()
  const item=inventoryItem(serial||'')
  const back=location.state?.from || '/builds?build='+serial
  return <div className="build-page"><Frame7/><main className="build-main"><Link className="inventory-link" to={back}>← Back to build</Link>
    <section className="build-card"><header><h2>Inventory details</h2></header>{item?<dl className="inventory-fields">{[
      ['Serial number',displaySerial(serial||'')],['Manufacturer',item.manufacturer],['Store',item.store],['Style',item.style||'—'],...(serial==='031626-811'?roseSpecs:[])
    ].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>:<p>Inventory item not found.</p>}</section></main></div>
}
