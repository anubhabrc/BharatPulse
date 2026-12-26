import 'server-only';
import {catalog} from './universe';
import {investorsForCompany} from './investors';
import {peerGroup,peerStage,type PeerCompany} from '@/domain/peers';

// Incubators and state programmes support hundreds of unrelated firms, so sharing one says little about being peers.
const NOT_A_SIGNAL=new Set(['incubator','government_programme','unclassified']);
let cached:{from:unknown;companies:PeerCompany[]}|undefined;
function peerCompanies():PeerCompany[] {
  const source=catalog.companies;
  if(cached?.from!==source)cached={from:source,companies:source.map(company=>({
    slug:company.slug,name:company.brand_name,category:company.facts.category,cities:company.facts.cities,stage:peerStage(company.rounds),funding_usd:company.facts.funding_usd,
    has_office:company.facts.has_office,closed:company.lifecycle?.status==='shut_down'||company.lifecycle?.status==='merged',
    investors:investorsForCompany(company.slug).filter(link=>!NOT_A_SIGNAL.has(link.kind)).map(link=>({slug:link.investor,name:link.name})),
  }))};
  return cached.companies;
}
export const peersForCompany=(slug:string)=>peerGroup(slug,peerCompanies());
