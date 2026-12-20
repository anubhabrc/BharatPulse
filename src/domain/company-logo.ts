import index from '../../data/company-logo-index.json';
import withdrawals from '../../data/company-logo-withdrawals.json';
import merges from '../../data/company-merges.json';

const publishedLogos=new Map(Object.entries(index).filter(([slug])=>!Object.hasOwn(withdrawals,slug)));
const mergedInto=new Map<string,string[]>();
for(const merge of merges)mergedInto.set(merge.to,[...mergedInto.get(merge.to)??[],merge.from]);

/** The slug whose logo file a company shows: its own, or a duplicate record merged into it (#114). */
export function publishedLogoSlug(slug:string):string|undefined{
  return publishedLogos.has(slug)?slug:mergedInto.get(slug)?.find(alias=>publishedLogos.has(alias));
}

export function publishedCompanyLogo(slug:string){
  const logoSlug=publishedLogoSlug(slug);
  return logoSlug?publishedLogos.get(logoSlug):undefined;
}
