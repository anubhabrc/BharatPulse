import {z} from 'zod';
import type {ArchiveCompany} from './notion-archive';

const schema=z.object({
  company_slug:z.string().min(1),
  area:z.string().min(1),
  geo_scope:z.literal('bengaluru_metro_periphery'),
  map_display:z.literal('periphery_highlight'),
});

export type BengaluruGeography=Omit<z.infer<typeof schema>,'company_slug'>;

export function bengaluruPeriphery(companies:ArchiveCompany[],input:unknown):Map<string,BengaluruGeography>{
  const known=new Set(companies.map(company=>company.slug));
  const entries=new Map<string,BengaluruGeography>();
  for(const {company_slug,...scope} of z.array(schema).parse(input)){
    if(!known.has(company_slug)||entries.has(company_slug))throw new Error('Invalid Bengaluru scope for '+company_slug);
    entries.set(company_slug,scope);
  }
  return entries;
}
