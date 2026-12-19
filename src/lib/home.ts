import {factOptions} from '@/domain/discovery-filters';
import type {ExplorerProps} from '../../app/components/company-explorer';
import {cache} from 'react';
import {listCompanies} from '@/lib/companies';
import {catalog} from '@/lib/universe';
import {companyInfo} from '@/lib/company-info';
import {offices} from '@/lib/offices';
import {archiveOptions,companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
import {buildStartupMap} from '@/domain/startup-map';
import {METROS,metroByName,placeOnMap,type Metro} from '@/domain/metros';
import {cityLabel} from '@/domain/city-names';
import {news} from '@/lib/news';
import {enrichDirectoryRows,enrichMapDirectory} from '@/lib/directory-signals';
import cities from '../../data/city-centres.json';
/** Stable cache key for a query string: last value wins per key, keys sorted (matches zod's single-value filters). */
export const homeDataKey=(params:URLSearchParams)=>JSON.stringify(Object.fromEntries([...new Map([...params.entries()]).entries()].sort(([a],[b])=>a.localeCompare(b))));
export const homeData=cache(async (queryKey:string):Promise<ExplorerProps>=>{
  const {metro:metroParam,area:_area,...query}=JSON.parse(queryKey) as Record<string,string>;void _area;
  // Home shows one metro at a time (#88): Bengaluru unless ?metro= names another supported metro.
  const metro=metroByName(metroParam)??METROS[0];
  const parsed=companyFiltersSchema.safeParse({...query,city:metro.name});
  const filters=parsed.success?parsed.data:companyFiltersSchema.parse({city:metro.name});
  const metros=(METROS as readonly Metro[]).map(m=>({id:m.id,name:m.name,short:m.short,offices:offices.filter(o=>o.city===m.name).length})).filter(m=>m.offices>0);
  // Cities in the directory that the map does not cover yet: the city search on the map links them to the directory (#108).
  const cityCounts=new Map<string,number>();
  for(const company of catalog.companies){const label=cityLabel(company.city);if(label&&!/[(),/]/.test(label)&&!placeOnMap(label))cityCounts.set(label,(cityCounts.get(label)??0)+1);}
  const directoryCities=[...cityCounts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  let result:Awaited<ReturnType<typeof listCompanies>>|undefined;
  try{result=await listCompanies(filters);}catch{/* Keep the selected source explicit when unavailable. */}
  const options=result?.mode==='archive'?{...archiveOptions(catalog),facts:factOptions(catalog.companies.map(c=>c.facts))}:{cities:[],sectors:[],stages:[]};
  const map=result?.mode==='archive'?enrichMapDirectory(buildStartupMap(catalog,filters,cities.cities,companyInfo,cities.source_url,offices)):null;
  const names=new Map(catalog.companies.map(company=>[company.slug,[...new Set([...company.reported_names,...company.facts?.aliases??[],...company.directory_profile?.aliases??[],...company.directory_profile?.legal_name?[company.directory_profile.legal_name]:[]])]]));
  const searchCompanies=(result?.mode==='archive'?filterArchiveRows(catalog,{...filters,q:'',sort:'name'},offices):result?.companies??[]).map(company=>({slug:company.slug,name:company.brand_name,sector:company.sector,city:company.city,...(names.get(company.slug)?.some(name=>name!==company.brand_name)?{aliases:names.get(company.slug)?.filter(name=>name!==company.brand_name)}:{})}));
  return {metro:{id:metro.id,name:metro.name,short:metro.short},metros,directoryCities,indiaPins:offices.length,companies:enrichDirectoryRows(result?.companies??[]),total:result?.total??0,filters,options,mapData:map,searchCompanies,headlines:news.items.slice(0,12),mode:result?.mode??'unavailable',error:!result?'The selected repository could not be loaded. Please try again.':!parsed.success?`Some filters were invalid. Showing the ${metro.name} guide.`:null};
});
