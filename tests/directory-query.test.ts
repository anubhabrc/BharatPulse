import test from 'node:test';
import assert from 'node:assert/strict';
import {directoryResults} from '../src/domain/directory-query';
import type {CompanyRow} from '../src/domain/archive-queries';
import assets from '../data/company-logos.json';
import logoIndex from '../data/company-logo-index.json';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {prepareCompanyLogos} from '../scripts/prepare-company-logos.mjs';
const row=(slug:string,extra:Partial<CompanyRow>={}):CompanyRow=>({slug,brand_name:slug,city:'Bengaluru',sector:null,tracked_event_count:0,tracked_amount_usd:null,unpriced_event_count:0,is_demo:false,latest_announced_on:null,flagged_event_count:0,...extra});
test('directory pagination recovers from stale offsets without changing the matched cohort',()=>{
  const rows=[row('a'),row('b'),row('c')];
  assert.deepEqual(directoryResults(rows,0,2).companies.map(company=>company.slug),['a','b']);
  assert.deepEqual(directoryResults(rows,999,2),{companies:[rows[2]],offset:2,total:3});
  assert.deepEqual(directoryResults([],500,24),{companies:[],offset:0,total:0});
});
test('published logo assets are exact static PNGs with provenance and current checksums',async()=>{
 prepareCompanyLogos();
 assert.ok(assets.logos.length>=20);assert.equal(new Set(assets.logos.map(l=>l.company_slug)).size,assets.logos.length);
 assert.equal(assets.logos.find(l=>l.company_slug==='smallcase')?.asset_url,'https://www.smallcase.com/static/favicon/apple-icon-180x180.png');
 for(const logo of assets.logos){
  assert.match(logo.src,/^\/company-logos\/(?:\d{4}-\d{2}-\d{2}(?:-[a-z0-9]+)*\/)?[a-z0-9-]+-[a-f0-9]{12}\.png$/);
  const bytes=await readFile('public'+logo.src);
  assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),logo.sha256);
  assert.ok(logo.source_url.startsWith('https://')&&(logo.asset_url===null||logo.asset_url.startsWith('https://')));
  assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256);
  assert.match(logo.source_sha256,/^[a-f0-9]{64}$/);
 }
});

test('compact mark lookup matches the public asset manifest',()=>{
 const lookup=Object.fromEntries(assets.logos.map(logo=>[logo.company_slug,[logo.sha256.slice(0,12),logo.surface,...logo.src.split('/').slice(2,-1)]]));
 assert.deepEqual(logoIndex,lookup);
});
