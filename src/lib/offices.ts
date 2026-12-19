import 'server-only';
import snapshot from '../../data/bengaluru-offices.json';
import periphery from '../../data/bengaluru-periphery-offices.json';
import delhiNcr from '../../data/offices-delhi-ncr.json';
import mumbai from '../../data/offices-mumbai.json';
import {parseOffices,type OfficeLocation} from '@/domain/offices';
import {canonicalCompanySlug} from '@/domain/company-merges';
import {inCity} from '@/domain/metros';
const metroOffices=[...delhiNcr.offices,...mumbai.offices] as unknown[];
export const offices=parseOffices([...snapshot.offices,...periphery.offices,...metroOffices].map(office=>({...(office as OfficeLocation),company_slug:canonicalCompanySlug((office as OfficeLocation).company_slug)})));
/** A company's office in the given city, or its first accepted office (Bengaluru offices come first). */
export const findOffice=(slug:string,city?:string|null)=>offices.find(office=>office.company_slug===slug&&(!city||inCity(office.city,city)))??offices.find(office=>office.company_slug===slug);
/** Every accepted office of a company, one per metro, Bengaluru first (#93 many offices, #108 profile shows each). */
export const officesFor=(slug:string)=>offices.filter(office=>office.company_slug===slug);
