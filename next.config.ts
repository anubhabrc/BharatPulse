import type {NextConfig} from 'next';
import companyMerges from './data/company-merges.json';

const config:NextConfig={
  async redirects(){
    return companyMerges.flatMap(({from,to})=>['/company','/api/companies'].map(prefix=>({
      source:prefix+'/'+from,
      destination:prefix+'/'+to,
      permanent:true,
    })));
  },
};
export default config;
