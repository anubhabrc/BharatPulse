import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER,PHASE_PRODUCTION_BUILD} from 'next/constants';
import {prepareCompanyLogos} from './scripts/prepare-company-logos.mjs';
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
export default function nextConfig(phase:string):NextConfig{
  if(phase===PHASE_PRODUCTION_BUILD||phase===PHASE_DEVELOPMENT_SERVER)prepareCompanyLogos();
  return config;
}
