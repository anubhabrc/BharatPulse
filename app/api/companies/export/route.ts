import {NextRequest,NextResponse} from 'next/server';
import {catalog} from '@/lib/universe';
import {offices} from '@/lib/offices';
import {companyFiltersSchema,filterArchiveRows} from '@/domain/archive-queries';
import {csvCell} from '@/domain/discovery-export';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const parsed=companyFiltersSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
 if(!parsed.success)return NextResponse.json({error:'Invalid export filters'},{status:400});
 const rows=filterArchiveRows(catalog,parsed.data,offices),companies=new Map(catalog.companies.map(c=>[c.slug,c])),locations=new Map(offices.map(o=>[o.company_slug,o]));
 const header=['Company','Stable ID','Reported city','Sector','Coverage','Tracked funding USD','Captured events','Latest captured funding date','Founders','Founding year','Global HQ city','Global HQ country','Accepted office','Office precision','Office kind','Office checked','Office address source','Office coordinate source','Website','Funding source','Bengaluru proof','Bengaluru evidence source','Legal name','Incorporated','Registration ID type','Registration ID','Bengaluru geographic scope','Recorded operating status'];
 const records=rows.map(row=>{const company=companies.get(row.slug)!,fact=company.facts!,office=locations.get(row.slug);return [row.brand_name,row.slug,row.city,row.sector,row.coverage,row.tracked_amount_usd,row.tracked_event_count,row.latest_announced_on,fact.founders.join('; '),fact.founded_year,fact.hq_city,fact.hq_country,office?'Yes':'Unknown',office?.precision,office?.kind,office?.checked_on,office?.address_source_url,office?.coordinate_source_url,company.website_url,company.rounds.length?catalog.source_url:company.directory_profile?.description?.source_url??company.directory_profile?.india_presence.source_url,company.directory_profile?.bengaluru_proof_pending?'Proof pending':company.directory_profile?.bengaluru_proof?.text,company.directory_profile?.bengaluru_proof?.url,company.directory_profile?.legal_name,company.directory_profile?.incorporated?.date,company.directory_profile?.incorporated?.id_type,company.directory_profile?.incorporated?.id??company.directory_profile?.bengaluru_proof?.registration,row.geo_scope,row.operating_status];});
 const body='\uFEFF'+[header,...records].map(row=>row.map(csvCell).join(',')).join('\r\n');
 return new NextResponse(body,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="bengaluru-listed-search.csv"','Cache-Control':'no-store'}});
}
