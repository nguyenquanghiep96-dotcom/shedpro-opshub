import {useSyncExternalStore} from 'react'
import {localTime,type Build,type Step} from './model'

const key='opshub.build-role'
function subscribe(refresh:()=>void){
  window.addEventListener('build-role',refresh)
  window.addEventListener('storage',refresh)
  return ()=>{window.removeEventListener('build-role',refresh);window.removeEventListener('storage',refresh)}
}
export function useCrew(){return useSyncExternalStore(subscribe,()=>localStorage.getItem(key)==='crew')}
export function changeRole(value:string){localStorage.setItem(key,value);window.dispatchEvent(new Event('build-role'))}
export function crewStep(s:Step){return !['approval','inspection','builder'].includes(s.id)}
export function assigned(b:Build){return b.manufacturerId==='rose' && b.builderId==='first'}
export function nextWork(b:Build){return b.steps.find(s=>crewStep(s)&&!s.completed)}
export function phase(b:Build){
  if(b.rejected)return 'Rejected'
  if(b.inStock)return 'In stock'
  if(b.steps.some(s=>s.id==='approval'&&!s.completed))return 'Requested'
  if(b.steps.some(s=>s.blocked))return 'Blocked'
  if(!nextWork(b))return b.steps.some(s=>s.id==='inspection'&&!s.completed)?'Waiting for QC':'QC passed'
  if(!b.builder||!b.scheduledDay)return 'Awaiting schedule'
  return 'In production'
}
export function today(){return localTime().slice(0,10)}
