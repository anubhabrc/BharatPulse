/** Read-only intake audit. Does not import companies, offices, jobs or logos into the app. */
import {readFile,readdir,stat,realpath,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {directoryEntrySchema,parseDirectoryEntries} from '../src/domain/directory-profile.ts';
import {composeCatalog} from '../src/domain/catalog.ts';
import {applyIdentityReviews} from '../src/domain/company-identity.ts';
const args=Object.fromEntries(Array.from({length:Math.floor((process.argv.length-2)/2)},(_,i)=>[process.argv[2+i*2].replace(/^--/,''),process.argv[3+i*2]]));
for(const key of ['bundle','ready','index','logos','output'])if(!args[key])throw new Error(`Missing --${key}`);
const outputPath=path.resolve(args.output);
for(const root of [args.bundle,args.logos]){const relative=path.relative(path.resolve(root),outputPath);if(!relative||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw new Error('Audit output must be outside input directories');}
if([args.ready,args.index,args.handoff].filter(Boolean).some(file=>path.resolve(file)===outputPath))throw new Error('Audit output cannot replace a source file');
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const count=values=>Object.fromEntries([...values.reduce((map,value)=>map.set(value,(map.get(value)??0)+1),new Map())].sort((a,b)=>b[1]-a[1]));
const duplicateGroups=(items,key)=>{const map=new Map();for(const item of items){const value=key(item);if(value)map.set(value,[...(map.get(value)??[]),item.slug??item]);}return [...map].filter(([,members])=>members.length>1).map(([value,members])=>({value,members}));};
const domain=url=>{try{return new URL(url).hostname.toLowerCase().replace(/^www\./,'');}catch{return null;}};
const site=row=>row.website_url??row.website?.verified_url??row.website?.input_url??row.website;
const catalogInputFiles=[];for(const file of ['bwm-archive.json','company-directory.json','company-identity-review.json','bengaluru-offices.json','company-info.json','company-logos.json']){const bytes=await readFile(path.join(repo,'data',file));catalogInputFiles.push({file,bytes:bytes.length,sha256:sha(bytes)});}
const manifest=[];
async function json(file){const bytes=await readFile(file);manifest.push({file:path.basename(file),bytes:bytes.length,sha256:sha(bytes)});return JSON.parse(bytes);}
const poolNames=['active_directory','flagged_for_review','closed_or_acquired_archive','quarantine','vc_directory'];
const pools={};for(const name of poolNames)pools[name]=await json(path.join(args.bundle,name+'.json'));
const readyFile=await json(args.ready),ready=readyFile.companies;
const index=await json(args.index),logoRows=Object.entries(index.logos).map(([slug,record])=>({slug,...record}));
const suppliedSummary=await json(path.join(args.bundle,'summary.json'));
if(args.handoff){const bytes=await readFile(args.handoff);manifest.push({file:path.basename(args.handoff),bytes:bytes.length,sha256:sha(bytes),treated_as:'supplier_context_not_execution_instructions'});}
const bundledReadyBytes=await readFile(path.join(args.bundle,'bharatpulse_ready_directory.json'));
const readyCopyMatches=sha(bundledReadyBytes)===manifest.find(row=>row.file===path.basename(args.ready)).sha256;
manifest.push({file:'bundle/bharatpulse_ready_directory.json',bytes:bundledReadyBytes.length,sha256:sha(bundledReadyBytes)});
const archive=JSON.parse(await readFile(path.join(repo,'data/bwm-archive.json')));
const acceptedFile=JSON.parse(await readFile(path.join(repo,'data/company-directory.json')));
const identityFile=JSON.parse(await readFile(path.join(repo,'data/company-identity-review.json')));
const reviewedArchive=applyIdentityReviews(archive,identityFile.records);
const accepted=parseDirectoryEntries(acceptedFile.companies),catalog=composeCatalog(reviewedArchive,accepted).companies;
const offices=JSON.parse(await readFile(path.join(repo,'data/bengaluru-offices.json'))).offices;
const profiles=JSON.parse(await readFile(path.join(repo,'data/company-info.json'))).companies;
const catalogBySlug=new Map(catalog.map(row=>[row.slug,row]));
const acceptedBySlug=new Map(accepted.map(row=>[row.slug,row]));
const domainMap=new Map();for(const row of catalog){const host=domain(row.website_url);if(host)domainMap.set(host,[...(domainMap.get(host)??[]),row.slug]);}
const all=poolNames.flatMap(pool=>pools[pool].map(row=>({...row,_pool:pool})));
const startups=all.filter(row=>row._pool!=='vc_directory');
function identity(row){const host=domain(site(row)),existing=catalogBySlug.get(row.slug),matches=domainMap.get(host)??[];
 const alias=identityFile.records.find(review=>review.status==='accepted'&&review.incoming_slug===row.slug&&review.incoming_slug!==review.canonical_slug);
 if(alias&&domain(alias.canonical_website_url)===host)return {kind:'reviewed_alias',matches:[alias.canonical_slug]};
 if(acceptedBySlug.has(row.slug))return {kind:domain(acceptedBySlug.get(row.slug).website_url)===host?'existing_reviewed_identity':'reviewed_slug_domain_conflict',matches:[row.slug]};
 if(existing){if(matches.some(slug=>slug!==row.slug))return {kind:'existing_slug_shared_domain',matches:[...new Set([row.slug,...matches])]};const old=domain(existing.website_url);return {kind:!old?'existing_slug_missing_current_domain':!host?'existing_slug_missing_incoming_domain':old===host?'existing_slug_same_domain':'existing_slug_domain_conflict',matches:[row.slug]};}
 if(matches.length)return {kind:'different_slug_same_domain',matches};
 return {kind:'new_catalog_candidate',matches:[]};
}
function rowsAudit(row){const flags=[],verification=row.verification??{},evidence=row.evidence??[],kind=row._pool;
 const establishment=evidence.filter(item=>item.kind==='establishment');
 if(establishment.length&&establishment.every(item=>/^HTTP\s+\d+\s+live official site\.?$/i.test(item.note??'')))flags.push('establishment_is_only_http_liveness');
 if(establishment.length&&establishment.every(item=>/^HTTP\s+\d+\s+live official site(?:; Bengaluru presence confirmed on official page)?\.?$/i.test(item.note??'')))flags.push('establishment_only_http_liveness_or_presence');
 if(establishment.length===0&&kind==='active_directory')flags.push('no_establishment_evidence');
 if(!evidence.length)flags.push('no_structured_evidence');
 else if(evidence.every(item=>item.source==='bangalorestartupmap'||item.kind==='discovery_lead'))flags.push('discovery_only_evidence');
 if(row.sector?.canonical==='Consumer'&&/^B2B(?:\b|$)/i.test(row.sector?.sub_sector??''))flags.push('b2b_mapped_to_consumer_review');
 if(row.stage?.canonical==='Series B'&&/pre[ -]?series\s*b/i.test(row.stage?.current_lead??row.stage?.map_stage??row.stage?.bwm_latest_stage??''))flags.push('pre_series_b_promoted_to_series_b');
 if(row.stage?.canonical==='Series C+'&&/pre[ -]?series\s*c/i.test(row.stage?.current_lead??row.stage?.map_stage??row.stage?.bwm_latest_stage??''))flags.push('pre_series_c_promoted_to_series_c_plus');
 if(row.headquarters&&row.location?.verified_offices?.some(office=>office.address_source_url===row.headquarters.source_url)&&!acceptedBySlug.has(row.slug))flags.push('office_address_used_as_global_hq_review');
 const batch=(row.tags??[]).map(tag=>typeof tag==='string'?tag:tag.label).join(' ').match(/YC[^\d]*(20\d{2})/);
 if(batch&&row.founded_year?.value>Number(batch[1]))flags.push('founding_year_after_yc_batch_review');
 const socialHosts={x:['x.com','twitter.com'],twitter:['x.com','twitter.com'],linkedin:['linkedin.com'],github:['github.com'],youtube:['youtube.com','youtu.be'],instagram:['instagram.com'],facebook:['facebook.com','fb.com']};
 for(const [platform,url] of Object.entries(row.socials??{})){const hosts=socialHosts[platform],host=domain(url);if(hosts&&!hosts.some(allowed=>host===allowed||host?.endsWith('.'+allowed)))flags.push('social_link_host_mismatch:'+platform);}
 const founders=row.founders??[];
 if(founders.some(founder=>/\b(?:director|manager|founder|university|partner|team|contact)\b/i.test(founder.name??'')))flags.push('founder_name_role_or_organisation_review');
 if(new Set(founders.map(founder=>founder.name?.toLowerCase().trim())).size!==founders.length)flags.push('duplicate_founder_name');
 if(row.hiring&&row.hiring.open_roles_count===0)flags.push('zero_jobs_not_a_verified_vacancy_count');
 if(row.hiring?.open_roles_count>0&&!row.hiring.source_url)flags.push('jobs_without_employer_source_and_freshness');
 if(row.location?.map_location_lead?.geo_mismatch_flagged)flags.push('map_area_coordinate_mismatch');
 if(row._pool==='active_directory'&&(row.stage?.is_closed||row.stage?.is_acquired))flags.push('active_pool_with_closed_or_acquired_flag');
 return {pool:row._pool,slug:row.slug,name:row.brand_name??row.name,identity:identity(row),flags,supplier_status:verification.status??null,source_issues:verification.issues??[]};
}
const records=all.map(row=>{const entry=rowsAudit(row);entry.incoming_domain=domain(site(row));entry.current_domains=entry.identity.matches.map(slug=>({slug,domain:domain(catalogBySlug.get(slug)?.website_url)}));entry.ready_format_available=ready.some(candidate=>candidate.slug===row.slug);
 entry.planned_action=row._pool==='vc_directory'?'vc_discovery_review':row._pool==='quarantine'?'quarantine':row._pool==='closed_or_acquired_archive'?'archive_status_review':row._pool==='flagged_for_review'?'hold_for_research':entry.identity.kind.includes('conflict')||entry.identity.kind==='existing_slug_shared_domain'||entry.identity.kind==='different_slug_same_domain'?'resolve_identity':entry.identity.kind==='reviewed_alias'?'preserve_existing_identity':entry.identity.kind==='existing_reviewed_identity'?'preserve_reviewed_entry':entry.identity.kind==='new_catalog_candidate'?'new_admission_review':'enrichment_review';return entry;});
const readyAudit=ready.map(row=>{const result=directoryEntrySchema.safeParse(row),flags=[];const group=records.find(item=>item.slug===row.slug&&item.pool==='active_directory');
 if(group)flags.push(...group.flags);
 if(row.evidence.filter(item=>item.kind==='establishment').every(item=>/^HTTP\s+\d+\s+live official site\.?$/i.test(item.note??''))&&row.evidence.some(item=>item.kind==='establishment'))flags.push('admission_policy_needs_establishment_beyond_live_website');
 for(const tag of row.tags)if(/^(?:Pre-Seed|Seed|Pre-Series [A-Z]|Series [A-Z]\+?|Bootstrapped|Public|Debt)$/.test(tag.label)){try{if(new URL(tag.source_url).pathname==='/')flags.push('stage_tag_cites_site_root_not_dated_event');}catch{}}
 const before=acceptedBySlug.get(row.slug);const changed=before?Object.keys(before).filter(key=>JSON.stringify(before[key])!==JSON.stringify(row[key])):[];
 return {slug:row.slug,identity:identity(row),schema_valid:result.success,approved_for_import:false,schema_errors:result.success?[]:result.error.issues.map(item=>({path:item.path.join('.'),message:item.message})),flags:[...new Set(flags)],changed_fields_from_reviewed_entry:changed};
});
let schemaBatch;try{parseDirectoryEntries(ready);schemaBatch={valid:true};}catch(error){schemaBatch={valid:false,message:error.message};}
let naiveComposition;try{composeCatalog(archive,[...accepted,...ready.filter(row=>!acceptedBySlug.has(row.slug))]);naiveComposition={succeeds:true};}catch(error){naiveComposition={succeeds:false,first_error:error.message};}
// Probe identity reconciliation separately; none of these supplier entries is admitted by the audit.
const canonicalReady=ready.map(row=>{const review=identityFile.records.find(review=>review.status==='accepted'&&review.incoming_slug===row.slug);return review?{...row,slug:review.canonical_slug}:row;});
let reconciledComposition;try{composeCatalog(reviewedArchive,[...accepted,...canonicalReady.filter(row=>!acceptedBySlug.has(row.slug))]);reconciledComposition={succeeds:true};}catch(error){reconciledComposition={succeeds:false,first_error:error.message};}
const coordinates=startups.flatMap(row=>(row.india_presence?.offices??[]).map(office=>({slug:row.slug,pool:row._pool,...office})));
const precise=coordinates.filter(item=>Number.isFinite(item.lat)&&Number.isFinite(item.lng));
const omittedRawPins=pools.active_directory.filter(row=>!(row.india_presence?.offices??[]).some(office=>Number.isFinite(office.lat)&&Number.isFinite(office.lng))&&Number.isFinite(row.location?.map_location_lead?.lat)&&Number.isFinite(row.location?.map_location_lead?.lng)).map(row=>({slug:row.slug,geo_mismatch_flagged:row.location.map_location_lead.geo_mismatch_flagged}));
const coordinateAudit=precise.map(item=>{const original=offices.find(office=>office.company_slug===item.slug&&office.latitude===item.lat&&office.longitude===item.lng);return {slug:item.slug,pool:item.pool,precision:item.precision,source:item.coordinate_source,exact_existing_office_match:!!original,eligible_for_new_office_pin:false};});
function csv(text){const rows=[],row=[];let cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if(c==='\n'&&!quoted){row.push(cell.replace(/\r$/,''));rows.push([...row]);row.length=0;cell='';}else cell+=c;}if(quoted)throw new Error('Unclosed CSV quote');if(cell||row.length){row.push(cell.replace(/\r$/,''));rows.push(row);}return rows;}
const csvAudit=[];for(const name of (await readdir(args.bundle)).filter(name=>name.endsWith('.csv'))){const bytes=await readFile(path.join(args.bundle,name));manifest.push({file:name,bytes:bytes.length,sha256:sha(bytes)});const [header,...data]=csv(bytes.toString('utf8'));const slugColumn=header.indexOf('slug'),expected=pools[name.replace('.csv','')]??[],slugs=data.map(row=>row[slugColumn]);csvAudit.push({file:name,count:data.length,columns:header.length,malformed_rows:data.filter(row=>row.length!==header.length).length,missing_json_slugs:expected.filter(row=>!slugs.includes(row.slug)).map(row=>row.slug),extra_csv_slugs:slugs.filter(slug=>!expected.some(row=>row.slug===slug))});}
const logoRoot=await realpath(args.logos),diskFiles=await readdir(logoRoot);const indexed=new Set();let sharp=null;
try{sharp=createRequire(import.meta.url)('sharp');}catch{}
function format(bytes){if(bytes.length<4)return 'unknown';if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';if(bytes[0]===255&&bytes[1]===216)return 'jpg';if(bytes.toString('ascii',0,3)==='GIF')return 'gif';if(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return 'webp';if(bytes.readUInt32LE(0)===65536)return 'ico';if(/<svg[\s>]/i.test(bytes.toString('utf8')))return 'svg';return 'unknown';}
const logoAudit=[];for(const row of logoRows){const flags=[],local=row.local_path,entry={slug:row.slug,pool:row.pool,supplier_status:row.status,source:row.source??null,brand_identity_review_required:true,flags};
 const joined=startups.find(item=>item.slug===row.slug)??pools.vc_directory.find(item=>item.slug===row.slug);entry.current_catalog_match=identity({slug:row.slug,website_url:row.domain?`https://${row.domain}`:site(joined??{})});
 if(!local){entry.file_state='not_supplied';logoAudit.push(entry);continue;}
 const name=path.basename(local);indexed.add(name);entry.file=name;
 if(!/^assets\/logos\/[^/]+$/.test(local)){flags.push('noncanonical_local_path');logoAudit.push(entry);continue;}
 let file;try{file=await realpath(path.join(logoRoot,name));if(path.dirname(file)!==logoRoot)throw new Error();}catch{flags.push('missing_or_outside_logo_directory');logoAudit.push(entry);continue;}
 const info=await stat(file);entry.bytes=info.size;if(!info.size||info.size>8*1024*1024){flags.push('empty_or_oversized_file');logoAudit.push(entry);continue;}
 const bytes=await readFile(file);entry.sha256=sha(bytes);entry.hash_matches=entry.sha256===row.sha256;entry.detected_format=format(bytes);
 if(!entry.hash_matches)flags.push('hash_mismatch');if(entry.detected_format!==row.format)flags.push('format_mismatch');
 if(entry.detected_format==='svg'||row.format==='svg'){
  const text=bytes.toString('utf8');entry.vector=true;
  if(/<script[\s>]/i.test(text)||/\son[a-z]+\s*=/i.test(text)||/javascript\s*:/i.test(text))flags.push('svg_script_or_event_handler');
  if(/<(?:foreignObject|iframe)[\s>]/i.test(text))flags.push('svg_foreign_content');
  if(/(?:href|xlink:href)\s*=\s*["'](?:https?:|\/\/|file:)/i.test(text)||/@import\b|url\(\s*["']?(?:https?:|\/\/|file:)/i.test(text))flags.push('svg_external_reference_review');
  if(/<!ENTITY/i.test(text))flags.push('svg_entity_declaration');
 }else if(entry.detected_format==='ico'){
  entry.width=bytes[6]||256;entry.height=bytes[7]||256;flags.push('ico_needs_web_image_conversion');
 }else if(sharp){try{const meta=await sharp(bytes,{limitInputPixels:40_000_000}).metadata();entry.width=meta.width;entry.height=meta.height;entry.pages=meta.pages??1;entry.decode='metadata_ok';if(meta.width!==row.width||meta.height!==row.height)flags.push('dimension_metadata_mismatch');if(meta.width<32||meta.height<32)flags.push('small_raster_logo');if(entry.pages>1)flags.push('animated_logo_review');}catch(error){entry.decode_error=String(error.message).slice(0,180);flags.push(/pixel limit/i.test(error.message)?'raster_pixel_limit_exceeded':'raster_metadata_decode_failed');}}
 else flags.push('raster_decoder_unavailable');
 entry.file_state=flags.length?'review':'integrity_checked';logoAudit.push(entry);
}
const sharedHashes=duplicateGroups(logoAudit,row=>row.sha256);
for(const group of sharedHashes)for(const slug of group.members){const entry=logoAudit.find(row=>row.slug===slug);entry.flags.push('shared_logo_hash_brand_review');entry.file_state='review';}
const versionComparison=[];if(args.workspace){for(const name of [...poolNames.map(pool=>pool+'.json'),'bharatpulse_ready_directory.json','logos_index.json']){const file=path.join(args.workspace,name);try{const newer=JSON.parse(await readFile(file));const older=name==='logos_index.json'?index:name==='bharatpulse_ready_directory.json'?readyFile:pools[name.replace('.json','')];const strip=value=>JSON.parse(JSON.stringify(value,(key,item)=>key==='logo'?undefined:item));versionComparison.push({file:name,identical:JSON.stringify(older)===JSON.stringify(newer),equal_excluding_embedded_logo:JSON.stringify(strip(older))===JSON.stringify(strip(newer))});}catch{versionComparison.push({file:name,workspace_copy_unavailable:true});}}}
const result={audit_version:3,audited_at:new Date().toISOString(),scope:'Every supplied record and indexed local asset scanned; source claims and brand identity are not independently recertified.',input_files:manifest,catalog_input_files:catalogInputFiles,provided_summary:suppliedSummary,workspace_version_comparison:versionComparison,
 current:{archive_companies:archive.companies.length,reviewed_entries:accepted.length,catalog_records:catalog.length,accepted_offices:offices.length,identity_reviews:count(identityFile.records.map(row=>row.status)),profile_enrichments:profiles.length,combined_profiles:new Set([...profiles.map(row=>row.slug),...accepted.map(row=>row.slug)]).size,archive_retrieved_at:archive.retrieved_at},
 counts:Object.fromEntries(poolNames.map(name=>[name,pools[name].length])),startups:startups.length,all_entities:all.length,
 structural:{duplicate_ready_copy_matches:readyCopyMatches,current_catalog_domain_collisions:duplicateGroups(catalog,row=>domain(row.website_url)),cross_pool_duplicate_slugs:duplicateGroups(all,row=>row.slug),active_domain_duplicates:duplicateGroups(pools.active_directory,row=>domain(site(row))),csv:csvAudit},
 ready:{count:ready.length,valid_records:readyAudit.filter(row=>row.schema_valid).length,batch_schema:schemaBatch,naive_composition:naiveComposition,reconciled_composition:reconciledComposition,identity_counts:count(readyAudit.map(row=>row.identity.kind)),policy_flags:count(readyAudit.flatMap(row=>row.flags)),records:readyAudit},
 pools:Object.fromEntries(poolNames.map(pool=>[pool,{identity_counts:count(records.filter(row=>row.pool===pool).map(row=>row.identity.kind)),flags:count(records.filter(row=>row.pool===pool).flatMap(row=>row.flags)),supplier_issues:count(records.filter(row=>row.pool===pool).flatMap(row=>row.source_issues))}])),records,
 coordinates:{all_office_rows:coordinates.length,with_coordinates:precise.length,active_with_coordinates:precise.filter(row=>row.pool==='active_directory').length,active_raw_pins_omitted_from_normalized_offices:omittedRawPins,by_pool_precision:count(coordinateAudit.map(row=>`${row.pool}:${row.precision}:${row.source}`)),exact_reuses:coordinateAudit.filter(row=>row.exact_existing_office_match).length,new_office_pins_approved:0,records:coordinateAudit},
 logos:{indexed_entities:logoRows.length,local_files:diskFiles.filter(file=>!file.startsWith('.')).length,bytes:logoAudit.reduce((sum,row)=>sum+(row.bytes??0),0),metadata_decoder:sharp?`sharp ${sharp.versions.sharp}`:null,index_states:count(logoRows.map(row=>row.status)),file_states:count(logoAudit.map(row=>row.file_state??'review')),flags:count(logoAudit.flatMap(row=>row.flags)),formats:count(logoAudit.filter(row=>row.detected_format).map(row=>row.detected_format)),sources:count(logoRows.filter(row=>row.local_path).map(row=>row.source)),duplicate_file_hashes:sharedHashes,unindexed_files:diskFiles.filter(name=>!name.startsWith('.')&&!indexed.has(name)),records:logoAudit}};
await mkdir(path.dirname(args.output),{recursive:true});await writeFile(args.output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({output:args.output,entities:result.all_entities,ready_records:ready.length,schema_valid:result.ready.valid_records,batch_schema_valid:schemaBatch.valid,raw_composition:naiveComposition,reconciled_composition:reconciledComposition,logo_files:result.logos.local_files,logo_states:result.logos.file_states,logo_flags:result.logos.flags},null,2));
