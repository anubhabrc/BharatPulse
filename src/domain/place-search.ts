import {METROS,placeOnMap,type Metro} from './metros';
import {cityLabel} from './city-names';

export interface PickerMetro {id:string;name:string;short:string;offices:number}
export interface DirectoryCity {name:string;count:number}

// One choice in the city dropdown: a whole metro, an area inside a metro (Noida, BKC), or a city that is in the
// directory but not on the map yet (Pune). Only the first two move the map (19 Dec 2026, #108).
export type PlaceChoice=
  |{kind:'metro';key:string;metro:Metro;offices:number}
  |{kind:'area';key:string;metro:Metro;area:string;edge:boolean;matched?:string}
  |{kind:'directory';key:string;city:string;count:number};

const FORMER_NAMES:Record<string,string>={gurgaon:'Gurugram',bombay:'Mumbai',bangalore:'Bengaluru','new delhi':'Delhi',ncr:'Delhi NCR',mmr:'Mumbai',blr:'Bengaluru','new bombay':'Navi Mumbai',vashi:'Navi Mumbai'};
const fold=(value:string)=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('en').replace(/[^a-z0-9]+/g,' ').trim();

/** Search the supported metros, their member cities and areas, and directory-only cities. Aliases (Gurgaon, Bombay,
 * Bangalore) resolve through the city gazetteer, so a granular city search always lands on its metro. */
export function searchPlaces(query:string,metros:readonly PickerMetro[],cities:readonly DirectoryCity[]):PlaceChoice[]{
  const q=fold(query);const offices=new Map(metros.map(m=>[m.id,m.offices]));
  const metroChoices:PlaceChoice[]=(METROS as readonly Metro[]).map(metro=>({kind:'metro',key:`m:${metro.id}`,metro,offices:offices.get(metro.id)??0}));
  if(!q)return metroChoices;
  const alias=fold(cityLabel(query.trim())??'');
  // Old and alternate names count while typing (gurg… -> Gurugram, bomb… -> Mumbai), not only once complete.
  const formerly=Object.entries(FORMER_NAMES).filter(([old])=>old.startsWith(q)).map(([,now])=>fold(now));
  const hit=(text:string)=>{const t=fold(text);return t.startsWith(q)||t.split(' ').some(w=>w.startsWith(q))||(!!alias&&t===alias)||formerly.includes(t);};
  const out:PlaceChoice[]=[];
  for(const choice of metroChoices)if(choice.kind==='metro'&&(hit(choice.metro.name)||hit(choice.metro.short)||[...choice.metro.members,...choice.metro.edge].some(m=>!choice.metro.areas.some(a=>a.cities?.includes(m))&&hit(m))))out.push(choice);
  for(const metro of METROS as readonly Metro[])for(const area of metro.areas){
    const matched=[area.name,...area.cities??[]].find(hit);
    if(matched)out.push({kind:'area',key:`a:${metro.id}:${area.name}`,metro,area:area.name,edge:!!area.edge,...(fold(matched)!==fold(area.name)?{matched}:{})});
  }
  for(const city of cities)if(hit(city.name)&&!placeOnMap(city.name))out.push({kind:'directory',key:`d:${city.name}`,city:city.name,count:city.count});
  return out.slice(0,14);
}

