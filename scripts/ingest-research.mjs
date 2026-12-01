/** Reproducible, offline read-model intake. Never changes source snapshots or accepted facts. */
import {readFile,readdir,writeFile,realpath} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {cleanResearchClaims} from '../src/domain/research-records.ts';
const args=Object.fromEntries(Array.from({length:Math.floor((process.argv.length-2)/2)},(_,i)=>[process.argv[2+i*2].replace(/^--/,''),process.argv[3+i*2]]));
for(const key of ['bundle','audit','logos','as-of','output'])if(!args[key])throw Error('Missing --'+key);
if(!/^\d{4}-\d{2}-\d{2}$/.test(args['as-of']))throw Error('Invalid date');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const bundle=await realpath(args.bundle),logoRoot=await realpath(args.logos),output=path.resolve(args.output);
for(const root of [bundle,logoRoot])if(output===root||output.startsWith(root+path.sep))throw Error('Output must not replace supplied evidence');
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const audit=await read(args.audit),manifest=[],inputs={};
// Every supplied file, including duplicate CSV projections and producer notes, remains traceable.
for(const file of (await readdir(bundle)).sort()){
 const bytes=await readFile(path.join(bundle,file));manifest.push({file,bytes:bytes.length,sha256:hash(bytes)});
 if(file.endsWith('.json'))inputs[file]=JSON.parse(bytes.toString());
}
for(const source of audit.input_files??[]){const current=manifest.find(x=>x.file===source.file);if(current&&current.sha256!==source.sha256)throw Error('Audit is stale: '+source.file);}
if(!Array.isArray(audit.input_files)||!Array.isArray(audit.catalog_input_files))throw Error('Regenerate a current directory audit with source and catalog hashes.');
for(const source of audit.catalog_input_files){const bytes=await readFile(path.join('data',source.file));if(hash(bytes)!==source.sha256)throw Error('Published data changed since audit: '+source.file);}
const ready=inputs['bharatpulse_ready_directory.json'].companies,readyBySlug=new Map(ready.map(row=>[row.slug,row]));
const publishedLogos=(await read('data/company-logos.json')).logos;
const publishedOffices=(await read('data/bengaluru-offices.json')).offices;
const publishedProfiles=[...(await read('data/company-info.json')).companies,...(await read('data/company-directory.json')).companies];
const ledger=new Map(),observations=[];
const recordFields=(value,prefix='')=>{
 if(value&&typeof value==='object'&&!Array.isArray(value)){for(const [key,part] of Object.entries(value))recordFields(part,prefix?prefix+'.'+key:key);}
 else if(Array.isArray(value)&&value.length){for(const part of value)recordFields(part,prefix+'[]');}
 else ledger.set(prefix,(ledger.get(prefix)??0)+1);
};
const fieldDecision=field=>/bwm_rounds|bwm_tracked|bwm_latest/.test(field)?{action:'reference_only',reason:'Reference to already owned archive events; never add these copies into funding totals.'}:/logo/.test(field)?{action:'reserve_asset',reason:'Asset index/hash retained; only independently reviewed marks are public branding.'}:/lat|lng|latitude|longitude|precision|pincode|location|offices|hsr_/.test(field)?{action:'retain_lead',reason:'Location evidence for office research; locality and third-party coordinates never become accepted pins automatically.'}:/verification|checks_passed|confidence_score/.test(field)?{action:'retain_claim',reason:'Supplier review metadata is a claim, not independent acceptance.'}:/hiring|team_size|fund_size|funding|investors/.test(field)?{action:'retain_claim',reason:'Useful research signal; do not mix with fresh employer jobs, valuations, lifetime funding or accepted totals.'}:{action:'retain_claim',reason:'Preserved with source and identity review state for profile/admission research.'};
for(const [poolName,pool] of Object.entries({active_directory:inputs['active_directory.json'],flagged_for_review:inputs['flagged_for_review.json'],closed_or_acquired_archive:inputs['closed_or_acquired_archive.json'],quarantine:inputs['quarantine.json'],vc_directory:inputs['vc_directory.json']})){
 for(const row of pool){
  const checked=audit.records.find(x=>x.slug===row.slug&&x.pool===poolName);if(!checked)throw Error('Missing audit identity '+row.slug);
  recordFields(row);
  const decisions=[],claims=cleanResearchClaims(structuredClone(row),decisions),issues=[...new Set([...checked.flags,...checked.source_issues])];
  delete claims.slug;delete claims.brand_name;
  // Repeated archive events remain references to the original owner; all extra investor/team fields survive.
  if(claims.funding?.bwm_rounds){claims.funding.bwm_round_references=claims.funding.bwm_rounds.map(r=>({id:r.id,source_urls:r.article_urls,notion_row_urls:r.notion_row_urls}));delete claims.funding.bwm_rounds;}
  const linkable=['reviewed_alias','existing_reviewed_identity','existing_slug_same_domain'].includes(checked.identity.kind)&&checked.identity.matches.length===1;
  const identity={status:poolName==='vc_directory'?'investor':linkable?'linked':'unresolved',company_slug:poolName!=='vc_directory'&&linkable?checked.identity.matches[0]:null,method:checked.identity.kind,candidates:checked.identity.matches};
  for(const field of Object.keys(claims))decisions.push({field,...fieldDecision(field)});
  if(linkable)decisions.push({field:'identity',action:'use_published',reason:'Link to the stable published identity; incoming fields remain claims unless separately reviewed.'});
  if(poolName==='quarantine')issues.push('quarantine_not_admissible_without_identity_review');
  if(row.slug==='apna'&&/560294/.test(JSON.stringify(row.location))){issues.push('job_identifier_mistaken_for_postcode');decisions.push({field:'location.first_party_bengaluru',action:'exclude',reason:'560294 in a jobs URL is a job identifier, not a Bengaluru postcode or office address.'});if(claims.location?.first_party_bengaluru){claims.location.first_party_bengaluru.pincodes=(claims.location.first_party_bengaluru.pincodes??[]).filter(x=>String(x)!=='560294');claims.location.first_party_bengaluru.confirmed=false;}}
  const batch=(row.tags??[]).join(' ').match(/YC[^\d]*(20\d{2})/);
  if(row.founded_year?.value>Number(args['as-of'].slice(0,4))||batch&&row.founded_year?.value>Number(batch[1]))issues.push('founding_year_timeline_conflict');
  if(row.sector?.canonical==='Consumer'&&/^B2B\b/i.test(row.sector.sub_sector??''))decisions.push({field:'sector',action:'retain_lead',reason:'Consumer/B2B classification conflicts; original business-model labels retained, not promoted into public sector filters.'});
  if(row.stage?.canonical==='Series B'&&/pre[ -]?series\s*b/i.test(row.stage.current_lead??row.stage.map_stage??row.stage.bwm_latest_stage??'')){claims.stage.canonical='Pre-Series B';decisions.push({field:'stage.canonical',action:'fix',reason:'Preserved the explicit Pre-Series B label instead of promoting it to Series B.'});}
  if(row.stage?.canonical==='Series C+'&&/pre[ -]?series\s*c/i.test(row.stage.current_lead??row.stage.map_stage??row.stage.bwm_latest_stage??'')){claims.stage.canonical='Pre-Series C';decisions.push({field:'stage.canonical',action:'fix',reason:'Preserved the explicit Pre-Series C label instead of promoting it to Series C+.'});}
  const urls=new Set();const collect=v=>{if(typeof v==='string'&&/^https?:\/\//.test(v)){try{const u=new URL(v);if(!u.username&&!u.password)urls.add(v);}catch{}}else if(Array.isArray(v))v.forEach(collect);else if(v&&typeof v==='object')Object.entries(v).filter(([key])=>key!=='logo').forEach(([,v])=>collect(v));};collect(claims);
  const resolvedIssues=[];
  if(linkable&&poolName!=='vc_directory'){
   const office=publishedOffices.find(o=>o.company_slug===identity.company_slug),profile=publishedProfiles.find(p=>p.slug===identity.company_slug&&p.founders?.length);
   for(const [issue,known,field,reason] of [['missing_coordinates',office,'location','A source-linked accepted office now supplies the missing point. Use the published office; do not accept the incoming coordinate lead.'],['missing_founders',profile,'founders','Sourced founder names are available on the published profile. Use those names and their evidence; retain the original missing-data flag for history.']])if(known&&issues.includes(issue)){issues.splice(issues.indexOf(issue),1);resolvedIssues.push(issue);decisions.push({field,action:'use_published',reason});}
  }
  const alternate=readyBySlug.get(row.slug);if(alternate){recordFields(alternate,'ready_projection');claims.ready_projection=cleanResearchClaims(alternate,decisions,'ready_projection');decisions.push({field:'ready_projection',action:'reference_only',reason:'Schema-ready projection of this source identity, not an additional company or acceptance review.'});}
  claims.logo={asset_slug:row.slug,supplier_status:row.logo?.status??null};
  observations.push({id:poolName+':'+row.slug,slug:row.slug,name:row.brand_name??row.name,pool:poolName,source_file:poolName+'.json',source_row_sha256:hash(JSON.stringify(row)),checked_on:row.verification?.checked_on??null,identity,ready_format:!!alternate,source_claims:claims,issues:[...new Set(issues)],resolved_issues:resolvedIssues,decisions,source_urls:[...urls]});
 }
}
const assets=[];
for(const [slug,asset] of Object.entries(inputs['logos_index.json'].logos)){
 const reviewed=audit.logos.records.find(row=>row.slug===slug);if(!reviewed)throw Error('Missing asset audit '+slug);
 let localHash=null;
 if(asset.local_path){if(!/^assets\/logos\/[^/]+$/.test(asset.local_path))throw Error('Unsafe asset path');const file=await realpath(path.join(logoRoot,path.basename(asset.local_path)));if(path.dirname(file)!==logoRoot)throw Error('Asset escapes approved root');localHash=hash(await readFile(file));if(localHash!==asset.sha256)throw Error('Asset changed since supplier index: '+slug);}
 const knownWrong=slug==='smallcase',published=publishedLogos.some(row=>row.company_slug===slug&&row.source_sha256===localHash);
 assets.push({slug,pool:asset.pool,source_url:asset.source_url??null,local_file:asset.local_path?path.basename(asset.local_path):null,sha256:localHash,format:reviewed.detected_format??asset.format??null,width:reviewed.width??asset.width??null,height:reviewed.height??asset.height??null,integrity:reviewed.file_state??'review',flags:[...reviewed.flags,...knownWrong?['wrong_brand_illustration']:[]],decision:knownWrong?'excluded_wrong_brand':published?'published_reviewed_mark':asset.local_path?'reserve_for_brand_review':'not_supplied'});
}
const knownFiles=new Set(assets.map(a=>a.local_file).filter(Boolean)),unindexed=(await readdir(logoRoot)).filter(name=>!name.startsWith('.')&&!knownFiles.has(name));if(unindexed.length)throw Error('Unindexed assets must be reviewed: '+unindexed.join(', '));
const summary={source_observations:observations.length,startup_observations:observations.filter(r=>r.pool!=='vc_directory').length,investor_observations:observations.filter(r=>r.pool==='vc_directory').length,linked_observations:observations.filter(r=>r.identity.status==='linked').length,unresolved_startup_observations:observations.filter(r=>r.identity.status==='unresolved').length,ready_projections:ready.length,asset_records:assets.length,local_assets:assets.filter(a=>a.local_file).length,published_reviewed_assets:assets.filter(a=>a.decision==='published_reviewed_mark').length,flagged_assets:assets.filter(a=>a.flags.length).length,source_gaps_covered:observations.reduce((n,r)=>n+r.resolved_issues.length,0),automatic_fixes:observations.reduce((n,r)=>n+r.decisions.filter(d=>d.action==='fix').length,0),excluded_field_occurrences:observations.reduce((n,r)=>n+r.decisions.filter(d=>d.action==='exclude').length,0)};
const intake={schema_version:1,as_of:args['as-of'],manifest,catalog_context:audit.catalog_input_files,summary,field_ledger:[...ledger].sort(([a],[b])=>a.localeCompare(b)).map(([field,observations])=>({field,observations,...fieldDecision(field)})),observations,assets};
await writeFile(output,JSON.stringify(intake)+'\n');console.log(JSON.stringify({output:args.output,summary,field_paths:intake.field_ledger.length,source_files:manifest.length,bytes:Buffer.byteLength(JSON.stringify(intake))},null,2));
