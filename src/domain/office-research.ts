import {z} from 'zod';
import {officeSchema} from './offices';
import {companyInfoSchema} from './company-info';

const {review_status:_accepted,...candidateFields}=officeSchema.shape;
// Candidates share coordinate/provenance constraints, but never claim accepted status.
const candidateSchema=z.object(candidateFields).strict().superRefine((candidate,ctx)=>{
  const result=officeSchema.safeParse({...candidate,review_status:'accepted'});
  if(!result.success)for(const issue of result.error.issues)ctx.addIssue({...issue,path:issue.path});
});
const evidenceSchema=z.object({kind:z.enum(['address','coordinate','identity','product']),url:z.url().refine(url=>new URL(url).protocol==='https:'&&!new URL(url).username&&!new URL(url).password),note:z.string().min(10).max(600)}).strict();
export const officeResearchReturnSchema=z.object({
  version:z.literal(1),batch_id:z.string().regex(/^[A-Z]\d{2,3}$/),checked_on:z.iso.date(),
  records:z.array(z.object({company_slug:z.string().min(1),status:z.enum(['proposed','needs_review','no_public_office']),office:candidateSchema.nullable(),profile:companyInfoSchema.nullable().optional(),evidence:z.array(evidenceSchema).max(8),reason:z.string().min(10).max(1000)}).strict()).min(1).max(50),
}).strict().superRefine((batch,ctx)=>{
  for(const [index,record] of batch.records.entries()){
    const path=['records',index];
    if(record.profile&&(record.profile.slug!==record.company_slug||!record.evidence.some(e=>e.kind==='product'&&e.url===record.profile!.description.source_url)))ctx.addIssue({code:'custom',path,message:'Profile needs matching company and primary product evidence'});
    if(record.status==='proposed'){
      if(!record.office){ctx.addIssue({code:'custom',path,message:'Proposed office requires its evidence-bearing candidate'});continue;}
      if(record.company_slug!==record.office.company_slug)ctx.addIssue({code:'custom',path,message:'Office belongs to another company'});
      for(const [kind,url] of [['address',record.office.address_source_url],['coordinate',record.office.coordinate_source_url]])
        if(!record.evidence.some(e=>e.kind===kind&&e.url===url))ctx.addIssue({code:'custom',path,message:`Missing matching ${kind} evidence`});
    }else if(record.office)ctx.addIssue({code:'custom',path,message:'Held cases must not supply a publishable office'});
  }
});

/** Validation is read-only. A valid research return still requires source review. */
export function parseOfficeResearchReturn(input:unknown,assignment:{batch_id:string;slugs:string[]},acceptedSlugs:readonly string[],asOfDate:string){
  z.iso.date().parse(asOfDate);
  const batch=officeResearchReturnSchema.parse(input),assigned=new Set(assignment.slugs),accepted=new Set(acceptedSlugs),seen=new Set<string>();
  if(batch.batch_id!==assignment.batch_id)throw new Error('Wrong assigned batch');
  if(batch.checked_on>asOfDate)throw new Error('Future research date');
  for(const record of batch.records){
    if(!assigned.has(record.company_slug))throw new Error(`Unassigned company: ${record.company_slug}`);
    if(seen.has(record.company_slug))throw new Error(`Repeated company: ${record.company_slug}`);
    if(accepted.has(record.company_slug))throw new Error(`Office already accepted: ${record.company_slug}; use a separate correction review`);
    if(record.office&&record.office.checked_on>asOfDate)throw new Error('Future office check date');
    if(record.profile&&record.profile.checked_on>asOfDate)throw new Error('Future profile check date');
    seen.add(record.company_slug);
  }
  if(seen.size!==assigned.size)throw new Error('Every assigned company needs a proposed/held outcome');
  return batch;
}
