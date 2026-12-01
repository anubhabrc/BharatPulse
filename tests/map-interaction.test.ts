import test from 'node:test';
import assert from 'node:assert/strict';
import {spreadCompanyBubbles,BENGALURU_VIEW_BOUNDS,OFFICE_CLUSTER_OPTIONS} from '../src/domain/map-interaction';
import offices from '../data/bengaluru-offices.json';
test('shared-building companies fan out into separate screen bubbles, including near viewport edges',()=>{
  for(const anchor of [{x:0,y:0},{x:390,y:450},{x:195,y:225}]){
    const points=spreadCompanyBubbles(anchor,6,390,450);
    for(const [i,p] of points.entries()){
      assert.ok(p.x>=40&&p.x<=350&&p.y>=40&&p.y<=410);
      for(const q of points.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>36);
    }
  }
  assert.deepEqual(spreadCompanyBubbles({x:0,y:0},0,390,450),[]);
});
test('Bengaluru viewing bounds contain every accepted office; shared points stay clustered through maximum camera zoom',()=>{
  const [west,south,east,north]=BENGALURU_VIEW_BOUNDS;
  for(const office of offices.offices){assert.ok(office.longitude>=west&&office.longitude<=east&&office.latitude>=south&&office.latitude<=north,office.company_slug);}
  assert.ok(OFFICE_CLUSTER_OPTIONS.clusterMaxZoom>19);
  assert.ok(OFFICE_CLUSTER_OPTIONS.clusterRadius>=32);
});

test('sidebar selection exposes Aerchain and Ace Turtle individually while preserving shared office evidence',async()=>{
  const {selectedOfficeGroup}=await import('../src/domain/map-interaction');
  const companies=offices.offices.map(office=>({slug:office.company_slug,office}));
  const original=JSON.stringify(companies);
  for(const [slug,companions] of [['aerchain',['groww','kapiva','sharechat']],['groww',['aerchain']],['ace-turtle',['innoviti-technologies','apna']]] as const){
    const selected=companies.find(company=>company.slug===slug)!;
    const group=selectedOfficeGroup(companies,selected);
    assert.equal(group[0].slug,slug);
    for(const companion of companions)assert.ok(group.some(company=>company.slug===companion),companion);
    assert.deepEqual(new Set(group.map(company=>company.slug)),new Set(companies.filter(company=>company.office.longitude===selected.office.longitude&&company.office.latitude===selected.office.latitude).map(company=>company.slug)));
    const ids=new Set(group.map(company=>company.slug));
    assert.equal(companies.filter(company=>!ids.has(company.slug)).length+group.length,companies.length);
    assert.ok(group.every(company=>company.office.longitude===selected.office.longitude&&company.office.latitude===selected.office.latitude));
  }
  assert.equal(JSON.stringify(companies),original);
  assert.deepEqual(selectedOfficeGroup(companies,null),[]);
  const first=companies[0],nearby={slug:'nearby-distinct-point',office:{...first.office,longitude:first.office.longitude+.0000001}};
  assert.ok(!selectedOfficeGroup([...companies,nearby],first).some(company=>company.slug===nearby.slug));
});
