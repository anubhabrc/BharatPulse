import test from 'node:test';
import assert from 'node:assert/strict';
import {cityLabel} from '../src/domain/city-names';
import {companyFiltersSchema,filterArchiveRows,archiveOptions} from '../src/domain/archive-queries';
test('known city spelling variants share options and query scope while ambiguous labels remain explicit',()=>{
 assert.equal(cityLabel('Hyerabad'),'Hyderabad');assert.equal(cityLabel('TIruppur'),'Tiruppur');assert.equal(cityLabel('Not stated (IIT spinout)'),null);assert.equal(cityLabel('San Francisco (team mostly in Bengaluru)'),'San Francisco (team mostly in Bengaluru)');
 const make=(slug:string,city:string)=>({slug,city,brand_name:slug,website_url:null,sector:null,reported_names:[slug],reported_cities:[city],reported_sectors:[],rounds:[],tracked_amount_usd:null,unpriced_event_count:0,latest_announced_on:null});
 const snapshot={schema_version:1 as const,source_name:'test',source_url:'https://example.com',retrieved_at:'2026-12-01T00:00:00Z',coverage:{} as never,companies:[make('one','Hyerabad'),make('two','Hyderabad'),make('three','Belgaum')]};
 assert.deepEqual(archiveOptions(snapshot).cities,['Belagavi','Hyderabad']);const rows=filterArchiveRows(snapshot,companyFiltersSchema.parse({city:'Hyerabad'}));assert.equal(rows.length,2);assert.ok(rows.every(r=>r.city==='Hyderabad'));assert.equal(snapshot.companies[0].city,'Hyerabad');
});
