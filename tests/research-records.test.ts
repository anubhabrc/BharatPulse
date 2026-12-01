import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cleanResearchClaims,type ResearchDecision,type ResearchIntake} from '../src/domain/research-records';
import {selectedCompanySlug,companySelectionUrl} from '../src/domain/selection-url';
test('research sanitization retains useful fields while removing contacts, credentials and article bodies',()=>{
 const decisions:ResearchDecision[]=[],source={founders:[{name:'Public Founder'}],email:'private@example.com',funding:'1000000000',note:'Contact private@example.com or call +91 98888 77777',article_body:'Protected article text',website:'https://example.com?utm_source=test',token:'secret',source_url:'https://example.com?api_key=secret'};
 const clean=cleanResearchClaims(source,decisions) as Record<string,unknown>;
 assert.deepEqual(clean.founders,[{name:'Public Founder'}]);assert.equal(clean.funding,'1000000000');assert.equal(clean.website,'https://example.com/');assert.equal(clean.source_url,null);
 assert.equal('email' in clean,false);assert.equal('token' in clean,false);assert.equal('article_body' in clean,false);assert.ok(!JSON.stringify(clean).includes('private@example.com'));assert.ok(!JSON.stringify(clean).includes('98888'));assert.ok(decisions.some(d=>d.action==='fix'));assert.ok(decisions.some(d=>d.action==='exclude'));
 assert.equal(source.token,'secret');
});
test('all supplied pools, ready projections, field decisions and assets remain accounted for without changing public company counts',()=>{
 const data=JSON.parse(readFileSync(new URL('../data/research-intake.json',import.meta.url),'utf8')) as ResearchIntake;
 assert.equal(data.observations.length,1543);assert.equal(new Set(data.observations.map(r=>r.id)).size,1543);
 assert.equal(data.observations.filter(r=>r.pool==='vc_directory').length,74);assert.equal(data.observations.filter(r=>r.ready_format).length,315);
 assert.equal(data.assets.filter(a=>a.local_file).length,1483);assert.equal(data.assets.filter(a=>a.decision==='published_reviewed_mark').length,23);
 assert.equal(data.assets.find(a=>a.slug==='smallcase')?.decision,'excluded_wrong_brand');
 assert.ok(data.observations.some(r=>r.resolved_issues.length));assert.ok(data.observations.every(r=>r.resolved_issues.every(issue=>!r.issues.includes(issue))));
 assert.equal(data.observations.filter(r=>r.identity.status==='linked').length+data.observations.filter(r=>r.identity.status==='unresolved').length+74,1543);
 assert.ok(data.observations.every(r=>r.source_row_sha256.length===64&&r.decisions.length));assert.ok(data.field_ledger.length>=200);assert.ok(data.manifest.every(f=>f.sha256.length===64));
 const apna=data.observations.find(r=>r.slug==='apna')!;assert.ok(apna.issues.includes('job_identifier_mistaken_for_postcode'));
 const catalog=JSON.parse(readFileSync(new URL('../data/bwm-archive.json',import.meta.url),'utf8'));const admitted=JSON.parse(readFileSync(new URL('../data/company-directory.json',import.meta.url),'utf8'));
 const published=new Set([...catalog.companies,...admitted.companies].map(r=>r.slug));assert.ok(data.observations.filter(r=>r.identity.status==='linked').every(r=>published.has(r.identity.company_slug)));assert.equal(data.catalog_context.length,6);
});
test('selected-company URLs preserve filters and unrelated hash fields and reject malformed IDs',()=>{
 assert.equal(companySelectionUrl('https://example.com/?city=Bengaluru&rules=test#panel=open','ace-turtle'),'/?city=Bengaluru&rules=test#panel=open&company=ace-turtle');
 assert.equal(companySelectionUrl('https://example.com/?q=ravi#company=ace-turtle',null),'/?q=ravi');
 assert.equal(selectedCompanySlug('#company=ace-turtle'),'ace-turtle');assert.equal(selectedCompanySlug('#company=javascript:alert(1)'),null);assert.equal(selectedCompanySlug('#company=%2Fetc%2Fpasswd'),null);
});
