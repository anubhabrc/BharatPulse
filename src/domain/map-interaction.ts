// A bounded viewing extent, not an administrative boundary or office evidence.
// Includes the sourced Bengaluru Rural facility at Varadanahalli; this is a UI
// viewing extent, not an administrative boundary or inferred office position.
export const BENGALURU_VIEW_BOUNDS:[number,number,number,number]=[77.34,12.695,77.94,13.30];
export const BENGALURU_MIN_ZOOM=10.2;
export const OFFICE_CLUSTER_OPTIONS={cluster:true,clusterRadius:36,clusterMaxZoom:22,maxzoom:24} as const;
export interface ScreenPoint{x:number;y:number}
export const bubbleSpreadRadius=(count:number)=>Math.max(50,Math.min(92,count*13));
// Only screen positions are spread. Source GeoJSON and accepted coordinates stay intact.
export function spreadCompanyBubbles(anchor:ScreenPoint,count:number,width:number,height:number):ScreenPoint[]{
  if(!count)return [];
  const radius=bubbleSpreadRadius(count);
  const cx=Math.max(radius+48,Math.min(anchor.x,width-radius-48));
  const cy=Math.max(radius+75,Math.min(anchor.y,height-radius-92));
  return Array.from({length:count},(_,i)=>{const angle=-Math.PI/2+i*2*Math.PI/count;return {x:cx+Math.cos(angle)*radius,y:cy+Math.sin(angle)*radius};});
}

/** Selected offices are shown individually; fan-out never edits a geographic point. */
export function selectedOfficeGroup<T extends {slug:string;office?:{longitude:number;latitude:number}|null}>(companies:T[],selected:T|null):T[]{
  const current=selected&&companies.find(company=>company.slug===selected.slug);
  if(!current?.office)return [];
  const {longitude,latitude}=current.office;
  return [current,...companies.filter(company=>company.slug!==current.slug&&company.office?.longitude===longitude&&company.office?.latitude===latitude)];
}
