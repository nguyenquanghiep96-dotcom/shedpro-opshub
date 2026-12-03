export const demoModels:Record<string,{style:string,dimensions:string,date:string,due:string,note:string,colors:string}>={
  'B-001':{style:'Aframe Cabin (TCB)',dimensions:'10′ W × 16′ L × 7.4′ H',date:'2026-12-03',due:'2026-12-10',note:'Center the entry door on the front wall.',colors:'Clay / White / Charcoal'},
  'B-002':{style:'Aframe Genesis',dimensions:'16′ W × 20′ L',date:'2026-12-04',due:'2026-12-12',note:'Confirm roof finish before installing panels.',colors:'Cedar / Brown / Copper'},
  'B-003':{style:'[OPS] Tiny Home (Porch)',dimensions:'14′ W × 24′ L × 8′ H',date:'2026-12-07',due:'2026-12-17',note:'Check porch post spacing against the drawing.',colors:'Sand / Cream / Slate'},
  'B-004':{style:'OPS cottage',dimensions:'10′ W × 12′ L × 4′ H',date:'2026-12-08',due:'2026-12-15',note:'Fit the double doors before final trim.',colors:'Barn Red / White / Black'},
  'B-005':{style:'Ranch Cabin',dimensions:'12′ W × 26′ L × 9′ H',date:'2026-12-09',due:'2026-12-21',note:'Verify window placement on the long wall.',colors:'Graphite / White / Pewter'}
}
export const inventory = {
  'OT3712': {manufacturer:'5-Star Buildings', store:'5-Star Buildings - Cuba', style:'Garden Shed'},
  '222002W': {manufacturer:'Hometown Sheds', store:'Hometown Sheds - Lincolnton', style:''},
  '031626-811': {manufacturer:'Rose MNF (Demo Dev)', store:'Rose Store - Harrisonburg', style:'[NHUT] Studio'},
}
export type Serial = keyof typeof inventory
export const roseSpecs = [
  ['Unit','18873'],['Invoice','28457'],['Contract','26426'],['Owner','Rose OWNER'],
  ['Product type','Storage Building'],['Size (W × L × H)','10′ × 10′ × 7′'],['Base','Graphite'],
  ['Trim','[AT]Gray'],['Roof','Charcoal'],['Unit price','$9,679.00'],['Customer / order reference','Tax 03161138'],
]
const parts = ['Standard 6-panel door · 36″ × 80″','6″ front & back','Loft · None','Roof · Charcoal',
  'Roof · Architectural shingle','Roof pitch · 2/12','Siding · Graphite','Siding · LP Smart','Foundation · Cement',
  'Wall insulation · Vinyl clapboard','Insulated sides · All sides','Studs · Basic wood stud interior','Trim · [AT]Gray','Corner trim · Wide']
export const components = [['2','Standard window · 24″ × 36″'],...parts.map(name=>['1',name])]

export function buildingSheet(id:string, fallbackStyle:string){
  const model=demoModels[id]
  if(model)return {style:model.style,specs:[['Product type','Storage Building'],['Dimensions',model.dimensions],['Material','LP Smart'],['Base / trim / roof',model.colors]],parts:[] as string[][],studio:false}
  const studio=id==='031626-811'
  const invoice=id==='rose-test-27'
  return {
    style:invoice?'Tien – A Frame Test Window Type':fallbackStyle||'Not recorded',
    specs:invoice?[['Invoice','28732'],['Product type','Storage Building'],['Dimensions','12′ W × 24′ L × 8′ H'],['Material','LP Smart'],['Base color','Beige - 0'],['Trim color','N/A'],['Roof color','N/A']]:
      studio?[['Invoice','28457'],['Product type','Storage Building'],['Dimensions','10′ W × 10′ L × 7′ H'],['Material','LP Smart'],['Base color','Graphite'],['Trim color','[AT]Gray'],['Roof color','Charcoal']]:[],
    parts:invoice?[['1','Roof material · Shingle (3Tab)'],['1','Siding color · Beige - 0'],['1','Siding material · LP Smart'],['1','Layout · Default']]:studio?components:[],
    studio
  }
}
