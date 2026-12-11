import {z} from 'zod';
import type {ArchiveSnapshot} from './notion-archive';
const https=z.url().refine(value=>{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password;});
const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const identityReviewSchema=z.object({
  incoming_slug:slug,canonical_slug:slug,status:z.enum(['accepted','needs_review']),proof:z.enum(['redirect','same_domain','misattributed_domain']),
  previous_website_url:https,canonical_website_url:https.nullable(),alias_names:z.array(z.string().min(2)),
  evidence_url:https,observed_destination:https,checked_on:z.iso.date(),note:z.string().min(30),
}).strict();
export type IdentityReview=z.infer<typeof identityReviewSchema>;
export const identityHost=(url:string)=>new URL(url).hostname.toLowerCase().replace(/^www\./,'');

/** Reviewed read-model corrections; the historical source snapshot stays unchanged. */
export function applyIdentityReviews(snapshot:ArchiveSnapshot,input:unknown):ArchiveSnapshot{
  const reviews=z.array(identityReviewSchema).parse(input).filter(review=>review.status==='accepted');
  const seen=new Set<string>();
  for(const review of reviews){
    const company=snapshot.companies.find(company=>company.slug===review.canonical_slug);
    if(!company||!company.website_url||!review.canonical_website_url)throw new Error(`Missing reviewed identity ${review.canonical_slug}`);
    if(seen.has(review.canonical_slug))throw new Error('Repeated canonical identity review');
    seen.add(review.canonical_slug);
    const old=identityHost(review.previous_website_url),next=identityHost(review.canonical_website_url);
    if(![old,next].includes(identityHost(company.website_url))||identityHost(review.observed_destination)!==next)throw new Error(`Identity evidence changed for ${review.canonical_slug}`);
    if(review.proof==='same_domain'&&old!==next)throw new Error('Alias domain mismatch');
    if(review.incoming_slug!==review.canonical_slug&&snapshot.companies.some(company=>company.slug===review.incoming_slug))throw new Error('Alias already exists as a separate company; review required');
    if(snapshot.companies.some(company=>company.slug!==review.canonical_slug&&company.website_url&&identityHost(company.website_url)===next))throw new Error(`Conflicting reviewed website for ${review.canonical_slug}`);
  }
  return {...snapshot,companies:snapshot.companies.map(company=>{
    const review=reviews.find(review=>review.canonical_slug===company.slug);
    return review?{...company,website_url:review.canonical_website_url!,reported_names:[...new Set([...company.reported_names,...review.alias_names])]}:company;
  })};
}
