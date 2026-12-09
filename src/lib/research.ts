import 'server-only';
import {canonicalCompanySlug} from '@/domain/company-merges';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {ResearchIntake} from '@/domain/research-records';
let snapshot:ResearchIntake|undefined;
/** A single labelled source layer; loaded only by research routes, never sent with map payloads. */
export function researchIntake():ResearchIntake{return snapshot??=JSON.parse(readFileSync(join(process.cwd(),'data/research-intake.json'),'utf8')) as ResearchIntake;}
export const findResearch=(id:string)=>{let normalized:string;try{normalized=decodeURIComponent(id);}catch{return undefined;}return researchIntake().observations.find(row=>row.id===normalized);};
export const researchForCompany=(slug:string)=>researchIntake().observations.filter(row=>row.identity.company_slug&&canonicalCompanySlug(row.identity.company_slug)===slug);
