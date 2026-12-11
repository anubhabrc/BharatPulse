import {NextRequest,NextResponse} from 'next/server';
import {catalog} from '@/lib/universe';
import {offices} from '@/lib/offices';
import {companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
import {csvCell} from '@/domain/discovery-export';
import {inCity} from '@/domain/metros';
import type {CompanySource} from '@/domain/notion-archive';
export const dynamic='force-dynamic';

export async function GET(request:NextRequest){
  const parsed=companyFiltersSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if(!parsed.success)return NextResponse.json({error:'Invalid export filters'},{status:400});
  const rows=filterArchiveRows(catalog,parsed.data,offices),companies=new Map(catalog.companies.map(company=>[company.slug,company]));
  const locations=new Map<string,typeof offices[number]>();for(const office of offices)if(!locations.has(office.company_slug)||(parsed.data.city&&inCity(office.city,parsed.data.city)))locations.set(office.company_slug,office);
  const header=['Company','Stable ID','City','Reported city','Sector','Description','Description source',
    'Tracked funding USD','Captured events','Latest captured funding date','Founders','Founding year','Global HQ city','Global HQ country',
    'Accepted office','Office precision','Office kind','Office checked','Office address source','Office coordinate source',
    'Website','Funding source','Bengaluru proof','Bengaluru evidence source','Legal name','Incorporated',
    'Registration ID type','Registration ID','Bengaluru geographic scope','Recorded operating status','Logo source'];
  const records=rows.map(row=>{
    const company=companies.get(row.slug)!,fact=company.facts,office=locations.get(row.slug),profile=company.directory_profile;
    const source=(field:CompanySource['field'])=>company.sources.find(source=>source.field===field)?.url;
    return [row.brand_name,row.slug,row.city,row.reported_city,row.sector,fact.description,source('description'),
      row.tracked_amount_usd,row.tracked_event_count,row.latest_announced_on,fact.founders.join('; '),fact.founded_year,fact.hq_city,fact.hq_country,
      office?'Yes':'Unknown',office?.precision,office?.kind,office?.checked_on,office?.address_source_url,office?.coordinate_source_url,
      company.website_url,source('funding'),profile?.bengaluru_proof_pending?'Proof pending':profile?.bengaluru_proof?.text,
      profile?.bengaluru_proof?.url,profile?.legal_name,profile?.incorporated?.date,profile?.incorporated?.id_type,
      profile?.incorporated?.id??profile?.bengaluru_proof?.registration,row.geo_scope,row.operating_status,source('logo')];
  });
  const body='\uFEFF'+[header,...records].map(row=>row.map(csvCell).join(',')).join('\r\n');
  return new NextResponse(body,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="listed-bharat-companies.csv"','Cache-Control':'no-store'}});
}
