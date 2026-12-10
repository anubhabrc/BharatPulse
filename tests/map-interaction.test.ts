import test from 'node:test';
import assert from 'node:assert/strict';
import {spreadCompanyBubbles,BENGALURU_VIEW_BOUNDS} from '../src/domain/map-interaction';
import offices from '../data/bengaluru-offices.json';
import {buildOfficeStacks,layoutOfficeMarkers} from '../src/domain/office-markers';
import type {MapCompany} from '../src/domain/startup-map';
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
test('Bengaluru viewing bounds contain every accepted office',()=>{
  const [west,south,east,north]=BENGALURU_VIEW_BOUNDS;
  for(const office of offices.offices){assert.ok(office.longitude>=west&&office.longitude<=east&&office.latitude>=south&&office.latitude<=north,office.company_slug);}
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

test('shared points form one stack led by the company with most tracked funding',()=>{
  const {longitude,latitude}=offices.offices[0];
  function company(slug:string,amount:number,point=longitude):MapCompany{
    return {
      slug,name:slug,city:'Bengaluru',sector:null,founders:[],description:null,hub_id:'bengaluru',
      office:{...offices.offices[0],longitude:point} as MapCompany['office'],
      directory_row:{tracked_amount_usd:String(amount),tracked_event_count:1} as MapCompany['directory_row'],
    };
  }
  const input=[company('second',100),company('first',200),company('nearby',100,longitude+.0001)];
  const stacks=buildOfficeStacks(input);
  assert.equal(stacks.length,2);
  assert.deepEqual(stacks[0].companies.map(item=>item.slug),['first','second']);
  assert.deepEqual(stacks[0].coordinates,[longitude,latitude]);
  assert.deepEqual(stacks[1].coordinates,[longitude+.0001,latitude]);
  assert.equal(input[0].slug,'second');
});

test('nearby distinct offices are selectable at city scale without zooming the map',()=>{
  const anchors=[{x:180,y:140},{x:182,y:141},{x:185,y:144},{x:220,y:150},{x:3000,y:200}];
  const positions=layoutOfficeMarkers(anchors,800,550);
  assert.deepEqual(positions[0],anchors[0]);
  assert.equal(positions[4],undefined);
  for(const [index,position] of positions.slice(0,4).entries()){
    assert.ok(position);
    assert.ok(Math.hypot(position.x-anchors[index].x,position.y-anchors[index].y)<=33);
    for(const other of positions.slice(index+1,4)){
      assert.ok(other&&Math.hypot(position.x-other.x,position.y-other.y)>=25);
    }
  }
});
