import 'server-only';
import snapshot from '../../data/bengaluru-offices.json';
import periphery from '../../data/bengaluru-periphery-offices.json';
import {parseOffices} from '@/domain/offices';
import {canonicalCompanySlug} from '@/domain/company-merges';
export const offices=parseOffices([...snapshot.offices,...periphery.offices].map(office=>({...office,company_slug:canonicalCompanySlug(office.company_slug)})));
export const findOffice=(slug:string)=>offices.find(office=>office.company_slug===slug);
