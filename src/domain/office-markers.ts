import type {MapCompany} from './startup-map';
import type {ScreenPoint} from './map-interaction';

export interface OfficeStack {
  key:string;
  coordinates:[number,number];
  companies:MapCompany[];
}

function compareCompanies(a:MapCompany,b:MapCompany):number {
  // The catalog has no popularity or traffic ranking. Use tracked funding as the available ordering signal.
  const amount=(company:MapCompany)=>Number(company.directory_row?.tracked_amount_usd??0);
  return amount(b)-amount(a)
    ||(b.directory_row?.tracked_event_count??0)-(a.directory_row?.tracked_event_count??0)
    ||a.name.localeCompare(b.name)||a.slug.localeCompare(b.slug);
}

/** Only equal accepted coordinates make a stack. Nearby offices retain separate anchors. */
export function buildOfficeStacks(companies:MapCompany[]):OfficeStack[] {
  const stacks=new Map<string,OfficeStack>();
  for(const company of companies){
    if(!company.office)continue;
    const {longitude,latitude}=company.office;
    const key=longitude+','+latitude;
    const stack=stacks.get(key);
    if(stack)stack.companies.push(company);
    else stacks.set(key,{key,coordinates:[longitude,latitude],companies:[company]});
  }
  const ranked=[...stacks.values()];
  ranked.forEach(stack=>stack.companies.sort(compareCompanies));
  return ranked.sort((a,b)=>compareCompanies(a.companies[0],b.companies[0]));
}

const gap=30;
const offsets:Array<readonly [number,number]>=[[0,0],[0,-17],[17,0],[-17,0],[0,17],[-14,-14],[14,-14],[-14,14],[14,14],
  [0,-31],[31,0],[-31,0],[0,31],[-23,-23],[23,-23],[-23,23],[23,23]];

/** Make space in the viewport without changing the points used by the map, filters, or area selections. */
export function layoutOfficeMarkers(anchors:ScreenPoint[],width:number,height:number):(ScreenPoint|undefined)[] {
  const cells=new Map<number,ScreenPoint[]>(),columns=Math.ceil(width/gap)+6;
  const cell=(x:number,y:number)=>y*columns+x;
  return anchors.map(anchor=>{
    if(anchor.x< -gap||anchor.x>width+gap||anchor.y< -gap||anchor.y>height+gap)return;
    let best=anchor,bestClearance=-1;
    for(const [dx,dy] of offsets){
      const candidate={x:anchor.x+dx,y:anchor.y+dy};
      if(candidate.x< -12||candidate.x>width+12||candidate.y< -12||candidate.y>height+12)continue;
      const x=Math.floor(candidate.x/gap),y=Math.floor(candidate.y/gap);
      let clearance=gap*gap;
      for(let row=y-1;row<=y+1;row++)for(let col=x-1;col<=x+1;col++){
        const neighbours=cells.get(cell(col,row));
        if(neighbours)for(const p of neighbours)clearance=Math.min(clearance,(p.x-candidate.x)**2+(p.y-candidate.y)**2);
      }
      if(clearance>bestClearance){best=candidate;bestClearance=clearance;}
      if(clearance===gap*gap)break;
    }
    const key=cell(Math.floor(best.x/gap),Math.floor(best.y/gap));
    const group=cells.get(key);
    if(group)group.push(best);else cells.set(key,[best]);
    return best;
  });
}
