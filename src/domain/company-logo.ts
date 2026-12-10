import index from '../../data/company-logo-index.json';
import withdrawals from '../../data/company-logo-withdrawals.json';

const publishedLogos=new Map(Object.entries(index).filter(([slug])=>!Object.hasOwn(withdrawals,slug)));

export function publishedCompanyLogo(slug:string){
  return publishedLogos.get(slug);
}
