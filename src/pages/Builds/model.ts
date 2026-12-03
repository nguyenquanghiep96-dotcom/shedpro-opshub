export type InspectionItem = {
  id: string
  name: string
  maxPoints: number
  scoringGuide?: string
}
export type Finding = InspectionItem & {
  result: 'pending' | 'clear' | 'defects' | 'na' | 'legacy'
  count: number
  points: number | null
  note: string
}

export type Step = {
  skipped?:boolean
  started?: string
  blocked?: string
  description?: string
  conditional?: boolean
  findings?: Finding[]
  id: string
  name: string
  scheduled: string
  completed: string
  by: string
  note: string
  checklist?: {name:string, done:boolean}[]
  notify: boolean
}

export function isRemovalLocked(step:Step){
  return step.id==='inspection'||!!step.conditional
}

export function newStep(id: string, name: string): Step {
  return { id, name, scheduled: '', completed: '', by: '', note: '', notify: false }
}

export function productionSteps(){
  return [newStep('approval','Approve Build'),newStep('floor','Floor'),newStep('wall','Wall'),
    newStep('roof','Roof'),newStep('openings','Doors & Windows'),newStep('inspection','Inspection')]
}

export const initialBuild = {
  due: '', note: 'Amy Pantoga', builder: '', defects: 0, inStock: false,
  steps: [
    newStep('approval', 'Approve Build'),
    newStep('serial', 'Assign Serial Number'),
    newStep('builder', 'Assign Builder'),
    newStep('inspection', 'Inspection'),
  ],
}

export function hasLegacySampleSteps(steps:{id:string,name:string}[]){
  return steps.length===initialBuild.steps.length&&initialBuild.steps.every(old=>steps.some(s=>s.id===old.id&&s.name===old.name))
}

export type Build = typeof initialBuild & {
  scheduleNote?:string
  scheduledDay?:string
  rejected?:boolean
  kind?:"stock"|"order"
  archivedSteps?:Step[]
  sourceTemplateId?: string
  sourceTemplate?: string
  productLine?: string
  manufacturerId?: string
  builderId?: string
  item?: {manufacturer: string, store: string, style: string}
}
export function localTime() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function stepTime(value: string) {
  return new Intl.DateTimeFormat('en-US', {dateStyle:'medium', timeStyle:'short'}).format(new Date(value))
}
export function dateLabel(value: string) {
  return value ? new Date(value).toLocaleDateString('en-US') : '—'
}

export function downloadWorksheet(build: Build) {
  const lines = ['Builder Worksheet · OT3712', 'Manufacturer: 5-Star Buildings', 'Store: 5-Star Buildings - Cuba',
    'Product: Garden Shed', 'Builder: ' + (build.builder || 'Unassigned'), 'Due on: ' + (build.due || '—'),
    'Order note: ' + build.note, '', ...build.steps.map((s, i) =>
      (i + 1) + '. ' + s.name + ' | Scheduled: ' + dateLabel(s.scheduled) + ' | ' +
      (s.completed ? 'Completed ' + dateLabel(s.completed) + ' by ' + (s.by || 'Unknown') : 'Incomplete') + '\n' + s.note)]
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'OT3712-builder-worksheet.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
