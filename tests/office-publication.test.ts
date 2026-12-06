import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import decisions from '../data/office-research-n01-2026-12-01.json';
import offices from '../data/bengaluru-offices.json';
import info from '../data/company-info.json';
test('N01 decisions preserve prior accepted offices and keep unresolved identity/subdivision candidates off the map',()=>{
  const original=offices.offices.slice(0,decisions.summary.previous_accepted);
  assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'),decisions.original_office_objects_sha256);
  assert.equal(new Set(decisions.records.map(r=>r.company_slug)).size,102);
  for(const record of decisions.records){
    const office=offices.offices.find(o=>o.company_slug===record.company_slug);
    if(record.status==='accepted'){
      assert.ok(office);assert.ok(record.source_checks.some(c=>c.field==='address'&&c.http_status===200));
      assert.ok(record.source_checks.some(c=>c.field==='coordinates'));
      assert.ok(record.evidence.some(e=>e.kind==='address'&&e.url===office.address_source_url));
      assert.ok(record.evidence.some(e=>e.kind==='coordinate'&&e.url===office.coordinate_source_url));
    }else if(office)assert.ok(office.checked_on>decisions.checked_on,record.company_slug);
  }
  for(const slug of ['ethereal-exploration-guild','peeko','maasi'])assert.equal(decisions.records.find(r=>r.company_slug===slug)?.status,'needs_review');
  assert.ok(offices.offices.some(o=>o.company_slug==='etherealx'));
  const newProfiles=decisions.records.flatMap(r=>'profile'in r&&r.profile?[r.profile]:[]);
  assert.equal(newProfiles.length,98);
  for(const p of newProfiles){assert.deepEqual(p.founders,[]);assert.equal(p.founded_year,null);assert.ok(info.companies.some(x=>x.slug===p.slug));}
});
