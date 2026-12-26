import {z} from 'zod';

const sourceUrl=z.url().refine(value=>{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;},'Use a public HTTPS source');
const fact=z.object({text:z.string().min(2).max(600),source_url:sourceUrl}).strict();
const METRO_PRODUCT_CITIES=new Set(['Delhi','New Delhi','Gurugram','Noida','Greater Noida','Ghaziabad','Faridabad','Mumbai','Navi Mumbai','Thane']);
export const directoryEntrySchema=z.object({
  slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),brand_name:z.string().min(2),aliases:z.array(z.string().min(2)).max(15),website_url:sourceUrl,
  description:fact.nullable(),sector:fact.nullable(),
  india_presence:z.object({cities:z.array(z.string().min(2)).min(1),source_url:sourceUrl,note:z.string().min(10)}).strict(),
  headquarters:z.object({city:z.string().min(2),country:z.string().min(2),source_url:sourceUrl}).strict().nullable(),
  founders:z.array(z.object({name:z.string().min(2),source_url:sourceUrl}).strict()),
  founded_year:z.object({value:z.number().int().min(1900).max(2100),source_url:sourceUrl}).strict().nullable(),
  careers:z.object({url:sourceUrl,source_url:sourceUrl}).strict().nullable(),
  tags:z.array(z.object({label:z.string().min(2).max(45),source_url:sourceUrl,observed_on:z.iso.date()}).strict()).max(4),
  evidence:z.array(z.object({kind:z.enum(['curation','establishment','independent_coverage']),url:sourceUrl,note:z.string().min(10)}).strict()).min(1),
  admission:z.object({status:z.literal('accepted'),basis:z.enum(['curated_and_established','established_product','editorial_exception','bengaluru_discovery_verified','bengaluru_independent_sources','bengaluru_registered_office','metro_product_in_use']),reason:z.string().min(30),checked_on:z.iso.date()}).strict(),
  legal_name:z.string().min(2).nullable().optional(),
  incorporated:z.object({date:z.iso.date(),year:z.number().int(),id:z.string().min(2),id_type:z.enum(['CIN','LLPIN']),registry:z.string().min(2),legal_status:z.string().nullable()}).strict().optional(),
  registry_check:z.literal('pending').optional(),
  bengaluru_proof:z.object({kind:z.string().min(2),text:z.string().min(2),url:sourceUrl,source:z.string().min(2),registration:z.string().min(2).optional()}).strict().optional(),
  bengaluru_proof_pending:z.literal(true).optional(),
  operating_status:z.object({kind:z.enum(['acquired','shut_down','product_acquired']),acquired_by:z.string().min(2).optional(),source_url:sourceUrl}).strict().optional(),
}).strict().superRefine((entry,ctx)=>{
  const basis=entry.admission.basis;
  const bengaluruAdmission=basis==='bengaluru_discovery_verified'||basis==='bengaluru_independent_sources'||basis==='bengaluru_registered_office';
  if(entry.registry_check&&entry.incorporated)
    ctx.addIssue({code:'custom',message:'Pending registration must not include incorporation details'});
  if(basis==='bengaluru_registered_office'&&(!entry.bengaluru_proof?.registration||entry.bengaluru_proof.kind!=='registered_office'))
    ctx.addIssue({code:'custom',message:'Registered-office evidence needs an identified registration'});
  const kinds=new Set(entry.evidence.map(e=>e.kind));
  if(!bengaluruAdmission&&(!entry.description||!entry.sector))
    ctx.addIssue({code:'custom',message:'Directory inclusion needs a sourced description and sector'});
  if(!bengaluruAdmission&&entry.evidence.length<2)
    ctx.addIssue({code:'custom',message:'Directory inclusion needs at least two evidence records'});
  if(bengaluruAdmission&&(!entry.india_presence.cities.includes('Bengaluru')||!entry.evidence.some(e=>e.url===entry.india_presence.source_url)))
    ctx.addIssue({code:'custom',message:'Bengaluru admissions need a linked source for the Bengaluru presence'});
  if(basis==='bengaluru_discovery_verified'&&!kinds.has('establishment'))
    ctx.addIssue({code:'custom',message:'Bengaluru discovery needs establishment evidence'});
  if(entry.admission.basis==='curated_and_established'&&(!kinds.has('curation')||!kinds.has('establishment')))
    ctx.addIssue({code:'custom',message:'Curated admission needs both discovery and establishment evidence'});
  // Owner rule #137: Delhi NCR and Mumbai products need their own metro address and one public sign of real use.
  if(basis==='metro_product_in_use'&&(!entry.india_presence.cities.every(c=>METRO_PRODUCT_CITIES.has(c))||!entry.evidence.some(e=>e.url===entry.india_presence.source_url)||!entry.evidence.some(e=>e.kind==='establishment'&&e.note.startsWith('Public sign of real use:'))))
    ctx.addIssue({code:'custom',message:'Metro product admission needs a Delhi NCR or Mumbai address source and a public sign of real use'});
  if((basis==='established_product'||basis==='bengaluru_independent_sources')&&new Set(entry.evidence.filter(e=>e.kind==='independent_coverage').map(e=>new URL(e.url).hostname)).size<2)
    ctx.addIssue({code:'custom',message:'Established product admission needs two independent publisher domains'});
});
export type DirectoryEntry=z.infer<typeof directoryEntrySchema>;
export function parseDirectoryEntries(input:unknown):DirectoryEntry[]{
  const entries=z.array(directoryEntrySchema).parse(input),slugs=new Set<string>(),domains=new Set<string>();
  for(const entry of entries){
    const host=new URL(entry.website_url).hostname.replace(/^www\./,'');
    if(slugs.has(entry.slug)||domains.has(host))throw new Error('Duplicate directory identity requires review');
    slugs.add(entry.slug);domains.add(host);
  }
  return entries;
}
