import {z} from 'zod';
import data from '../../data/company-merges.json';
import {sumUsd,type ArchiveSnapshot} from './notion-archive';

const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const companyMerges=z.array(z.object({
  from:slug,to:slug,alias:z.string().min(2),website:z.url().nullable(),registration:z.string().min(2).nullable(),
  basis:z.string().min(10).optional(),
})).parse(data);

const targets=new Map(companyMerges.map(merge=>[merge.from,merge.to]));
if(targets.size!==companyMerges.length||companyMerges.some(({to})=>targets.has(to)))
  throw new Error('Company redirects must be unique and point directly to canonical slugs');

export function canonicalCompanySlug(slug:string):string {
  return targets.get(slug)??slug;
}

/** Slugs merged into the given canonical slug (empty for most companies). */
export function mergedAliasSlugs(slug:string):string[] {
  return companyMerges.filter(merge=>merge.to===slug).map(merge=>merge.from);
}

/** Keep one record per canonical key, preferring the canonical company's own record over a merged duplicate's. */
export function preferCanonical<T>(rows:T[],slugOf:(row:T)=>string,keyOf:(row:T,canonical:string)=>string):T[] {
  const own=(row:T)=>canonicalCompanySlug(slugOf(row))===slugOf(row);
  const seen=new Set<string>(),out:T[]=[];
  for(const row of [...rows.filter(own),...rows.filter(row=>!own(row))]){
    const key=keyOf(row,canonicalCompanySlug(slugOf(row)));
    if(seen.has(key))continue;
    seen.add(key);out.push(row);
  }
  return rows.filter(row=>out.includes(row));
}

/** Project reviewed identities without modifying individual source rounds or their citations. */
export function mergeCompanyRecords(snapshot:ArchiveSnapshot):ArchiveSnapshot {
  const companies=new Map(snapshot.companies.map(company=>[company.slug,company]));
  for(const review of companyMerges){
    const canonical=companies.get(review.to);
    if(!canonical)throw new Error('Missing canonical company '+review.to);
    const alias=companies.get(review.from);
    const rounds=[...new Map([...canonical.rounds,...alias?.rounds??[]].map(round=>[round.id,round])).values()]
      .sort((a,b)=>(b.announced_on??'').localeCompare(a.announced_on??'')||a.id.localeCompare(b.id));
    companies.set(review.to,{
      ...canonical,
      reported_names:[...new Set([...canonical.reported_names,review.alias,...alias?.reported_names??[]])],
      reported_cities:[...new Set([...canonical.reported_cities,...alias?.reported_cities??[]])],
      reported_sectors:[...new Set([...canonical.reported_sectors,...alias?.reported_sectors??[]])],
      rounds,
      tracked_amount_usd:sumUsd(rounds.filter(round=>round.included_in_totals).map(round=>round.amount_usd)),
      unpriced_event_count:rounds.filter(round=>!round.amount_usd||!round.included_in_totals).length,
      latest_announced_on:rounds.find(round=>round.announced_on&&round.announced_on<=snapshot.retrieved_at.slice(0,10))?.announced_on??null,
    });
    companies.delete(review.from);
  }
  return {...snapshot,companies:[...companies.values()]};
}
