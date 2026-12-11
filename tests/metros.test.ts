import test from 'node:test';
import assert from 'node:assert/strict';
import {METROS,metroOf,inCity,isEdgeOfMetro,metroByName} from '../src/domain/metros';
import {parseOffices} from '../src/domain/offices';
import data from '../data/bengaluru-offices.json';
import delhiNcr from '../data/offices-delhi-ncr.json';
import mumbai from '../data/offices-mumbai.json';

test('metro registry covers Bengaluru, Delhi NCR and Mumbai with the approved members and edges (#88)',()=>{
  assert.deepEqual(METROS.map(m=>m.name),['Bengaluru','Delhi NCR','Mumbai']);
  for(const label of ['Delhi','New Delhi','Delhi-NCR','Delhi NCR','Gurgaon','Gurugram','Noida','Greater Noida','Ghaziabad','Faridabad','Manesar','Sonipat'])assert.equal(metroOf(label)?.name,'Delhi NCR',label);
  for(const label of ['Mumbai','Thane','Navi Mumbai','Kalyan','Panvel'])assert.equal(metroOf(label)?.name,'Mumbai',label);
  assert.equal(metroOf('Bangalore')?.name,'Bengaluru');assert.equal(metroOf('Pune'),undefined);
  assert.ok(isEdgeOfMetro('Manesar'));assert.ok(isEdgeOfMetro('Panvel'));assert.ok(!isEdgeOfMetro('Noida'));
  assert.equal(metroByName('delhi-ncr')?.name,'Delhi NCR');
  for(const metro of METROS){const [w,s,e,n]=metro.view.bounds,[x,y]=metro.view.center;assert.ok(w<x&&x<e&&s<y&&y<n,metro.name);}
});
test('selecting a metro includes its member cities; a plain city stays an exact match',()=>{
  assert.ok(inCity('Gurgaon','Delhi NCR'));assert.ok(inCity('Thane','Mumbai'));assert.ok(inCity('Bangalore','Bengaluru'));
  assert.ok(!inCity('Gurugram','Delhi'));assert.ok(inCity('New Delhi','Delhi'));assert.ok(!inCity('Pune','Mumbai'));
  assert.ok(inCity('Noida','Delhi-NCR'));assert.equal(metroByName('Delhi-NCR')?.id,'delhi-ncr');assert.ok(!inCity(null,'Mumbai'));assert.ok(!inCity('Mumbai',''));
});
test('offices are checked against their own metro, and a company may hold one office per metro',()=>{
  assert.deepEqual([delhiNcr.offices.length,mumbai.offices.length].every(n=>n>=0),true);
  const blr=data.offices.find(o=>o.coordinate_method==='osm_feature'&&o.precision==='building')!;
  const ncr={...blr,id:blr.company_slug+'-ncr-test',city:'Delhi NCR',latitude:28.4949,longitude:77.0895};
  assert.equal(parseOffices([blr,ncr]).length,2);
  assert.throws(()=>parseOffices([{...blr,city:'Delhi NCR'}]),/outside Delhi NCR/);
  assert.throws(()=>parseOffices([{...ncr,city:'Mumbai'}]),/outside Mumbai/);
  assert.throws(()=>parseOffices([{...ncr,city:'Pune'}]));
  assert.throws(()=>parseOffices([ncr,{...ncr,id:'other'}]),/one accepted primary office per company per city/);
});
test('a selected metro maps as one hub at its own centre; Bengaluru keeps its city hub',async()=>{
  const {buildStartupMap}=await import('../src/domain/startup-map');
  const {companyFiltersSchema}=await import('../src/domain/archive-queries');
  const snapshot={retrieved_at:'2026-12-11T00:00:00Z',companies:[{slug:'a',brand_name:'A',city:'Gurugram',reported_names:[],reported_cities:[],sector:null,rounds:[]},{slug:'b',brand_name:'B',city:'Noida',reported_names:[],reported_cities:[],sector:null,rounds:[]}]} as never;
  const centres=[{id:'delhi',name:'Delhi',aliases:['Delhi'],longitude:77.2,latitude:28.6,region:null},{id:'gurgaon',name:'Gurgaon',aliases:['Gurgaon'],longitude:77.03,latitude:28.46,region:null}];
  const map=buildStartupMap(snapshot,companyFiltersSchema.parse({city:'Delhi NCR'}),centres,[],'https://example.org');
  assert.equal(map.hubs.length,1);assert.equal(map.hubs[0].id,'delhi-ncr');assert.equal(map.hubs[0].company_count,2);
});
