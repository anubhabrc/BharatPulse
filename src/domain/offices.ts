import {METRO_NAMES,metroByName} from './metros';
import {z} from 'zod';

const httpsUrl=z.url().refine(value=>new URL(value).protocol==='https:'&&!new URL(value).username&&!new URL(value).password,'Use an HTTPS evidence URL');
// Owner decision 11 Dec 2026 (#87): a Google Maps marker for the company's own office is an accepted coordinate source.
export function isGoogleMapsUrl(value:string):boolean{
  const url=new URL(value),h=url.hostname.replace(/^www\./,'');
  return h==='maps.app.goo.gl'||h==='maps.google.com'||(h==='goo.gl'&&url.pathname.startsWith('/maps'))||(/^google\.[a-z.]+$/.test(h)&&url.pathname.startsWith('/maps'));
}
export const officeSchema=z.object({
  id:z.string().min(1),company_slug:z.string().min(1),city:z.enum(METRO_NAMES),entity_name:z.string().min(1),
  kind:z.enum(['registered_office','corporate_office','business_office','business_contact','public_facility']),address:z.string().min(20),place_name:z.string().min(2),
  precision:z.enum(['building','campus','locality']),longitude:z.number(),latitude:z.number(),
  address_source_url:httpsUrl,coordinate_source_url:httpsUrl,
  filter_tags:z.array(z.enum(['approximate_locality','third_party_corroborated'])).optional(),
  coordinate_method:z.enum(['osm_feature','company_published_map_link','google_maps_marker']).default('osm_feature'),
  checked_on:z.iso.date(),review_status:z.literal('accepted'),review_note:z.string().min(10),
}).strict().superRefine((office,ctx)=>{
  const box=metroByName(office.city)!.pinBox;
  if(office.latitude<box.lat[0]||office.latitude>box.lat[1])ctx.addIssue({code:'custom',path:['latitude'],message:`Latitude outside ${office.city}`});
  if(office.longitude<box.lng[0]||office.longitude>box.lng[1])ctx.addIssue({code:'custom',path:['longitude'],message:`Longitude outside ${office.city}`});
  if(office.coordinate_method==='osm_feature'&&!/^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/.test(office.coordinate_source_url))
    ctx.addIssue({code:'custom',path:['coordinate_source_url'],message:'An OSM feature is required'});
  if((office.precision==='locality')!==Boolean(office.filter_tags?.includes('approximate_locality')))
    ctx.addIssue({code:'custom',path:['filter_tags'],message:'A locality point requires the approximate locality tag'});
  if(office.precision==='locality'&&office.coordinate_method!=='osm_feature')
    ctx.addIssue({code:'custom',path:['coordinate_method'],message:'Use a sourced locality feature'});
  const host=(url:string)=>new URL(url).hostname.replace(/^www\./,'');
  if(office.coordinate_method==='google_maps_marker'&&!isGoogleMapsUrl(office.coordinate_source_url))
    ctx.addIssue({code:'custom',path:['coordinate_source_url'],message:'A Google Maps marker point requires its Google Maps link'});
  if(office.coordinate_method==='company_published_map_link'&&host(office.coordinate_source_url)!==host(office.address_source_url))
    ctx.addIssue({code:'custom',path:['coordinate_source_url'],message:'A company-published point requires the company address source host'});
});
export type OfficeLocation=z.infer<typeof officeSchema>;

export function parseOffices(input:unknown):OfficeLocation[]{
  const offices=z.array(officeSchema).parse(input),slugs=new Set<string>(),ids=new Set<string>();
  for(const office of offices){
    const key=office.company_slug+'|'+office.city;
    if(slugs.has(key)||ids.has(office.id))throw new Error('Only one accepted primary office per company per city is supported');
    slugs.add(key);ids.add(office.id);
  }
  return offices;
}
