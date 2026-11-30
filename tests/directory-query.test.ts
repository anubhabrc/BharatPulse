import test from 'node:test';
import assert from 'node:assert/strict';
import {directoryResults} from '../src/domain/directory-query';
import type {CompanyRow} from '../src/domain/archive-queries';
import assets from '../data/company-logos.json';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const row=(slug:string,extra:Partial<CompanyRow>={}):CompanyRow=>({slug,brand_name:slug,city:'Bengaluru',sector:null,tracked_event_count:0,tracked_amount_usd:null,unpriced_event_count:0,is_demo:false,latest_announced_on:null,flagged_event_count:0,...extra});
test('directory searches sourced founders, descriptions and aliases before pagination without requiring funding or offices',()=>{
 const rows=[row('a'),row('b',{description:'Enterprise procurement tools',founders:['Harsha Kadimishetty']}),row('c')];
 const aliases=new Map([['b','Previous Brand']]);
 for(const q of ['Harsha','enterprise tools','Previous Brand']){
  const result=directoryResults(rows,q,'all',new Set(),0,1,aliases);
  assert.equal(result.total,1);assert.equal(result.companies[0].slug,'b');assert.equal(result.companies[0].tracked_amount_usd,null);
 }
 assert.equal(directoryResults(rows,'unknown','all',new Set(),500,24).offset,0);
});
test('mapped and reviewed coverage remain separate and page boundaries recover from stale offsets',()=>{
 const rows=[row('a'),row('b',{coverage:'reviewed_directory'}),row('c')];
 assert.deepEqual(directoryResults(rows,'','mapped',new Set(['c']),0,24).companies.map(c=>c.slug),['c']);
 assert.deepEqual(directoryResults(rows,'','reviewed',new Set(['c']),0,24).companies.map(c=>c.slug),['b']);
 assert.equal(directoryResults(rows,'','all',new Set(),999,2).offset,2);
 assert.deepEqual(directoryResults(rows,'','all',new Set(),0,2).companies.map(c=>c.slug),['a','b']);
});
test('published logo assets are exact static PNGs with provenance and current checksums',async()=>{
 assert.ok(assets.logos.length>=20);assert.equal(new Set(assets.logos.map(l=>l.company_slug)).size,assets.logos.length);
 assert.ok(!assets.logos.some(l=>l.company_slug==='smallcase'));
 for(const logo of assets.logos){
  assert.match(logo.src,/^\/company-logos\/[a-z0-9-]+-[a-f0-9]{12}\.png$/);
  const bytes=await readFile('public'+logo.src);
  assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),logo.sha256);
  assert.ok(logo.source_url.startsWith('https://')&&logo.asset_url.startsWith('https://'));
  assert.match(logo.source_sha256,/^[a-f0-9]{64}$/);
 }
});
