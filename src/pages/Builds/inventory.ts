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
