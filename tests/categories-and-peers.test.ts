import test from 'node:test';
import assert from 'node:assert/strict';
import {categorize,categoryById,CATEGORIES} from '../src/domain/categories';
import {peerGroup,peerStage,type PeerCompany} from '../src/domain/peers';
import {parseFilterRules} from '../src/domain/discovery-filters';
import reviewed from '../data/company-categories.json';
import directory from '../data/company-directory.json';
import archive from '../data/bwm-archive.json';

const id=(sector:string|null,description:string|null)=>categorize({sector,description})?.id;
test('different spellings of one sector share a category, and look-alike words do not',()=>{
  for(const label of ['Skincare','Skincare Brand','D2C Skincare','Skincare (D2C)'])assert.equal(id(label,null),'beauty');
  assert.equal(id('Medtech',null),'medtech');assert.equal(id('Environmental Services',null),'climate');
  assert.equal(id('Managed Office Space Provider',null),'property');assert.equal(id('Pickleball Gear',null),'gaming');
});
test('a new company is sorted from its description when the label is broad or missing',()=>{
  assert.equal(id('Fintech','Offers collateral-free business loans to small shops.'),'lending');
  assert.equal(id(null,'Runs a chain of dental clinics across Mumbai.'),'health');
  assert.equal(id('Technology','Makes electric scooters for city commuting.'),'ev');
  assert.equal(id('AI','Builds software for banks and insurers.'),'software');
});
test('an exact category name works as a sector label, and no evidence means no category',()=>{
  for(const category of CATEGORIES)assert.equal(id(category.name,'Sells insurance and loans.'),category.id,category.name);
  assert.equal(categorize({sector:null,description:null}),null);assert.equal(categorize({sector:null,description:'A company in India.'}),null);
});
test('reviewed corrections name real companies and real categories',()=>{
  const slugs=new Set([...directory.companies,...archive.companies].map(company=>company.slug));
  for(const [slug,category] of Object.entries(reviewed.categories)){assert.ok(categoryById(category),slug+' '+category);assert.ok(slugs.has(slug),slug);}
});
const make=(slug:string,patch:Partial<PeerCompany>={}):PeerCompany=>({slug,name:slug,category:'Lending & credit',cities:['Mumbai'],stage:null,funding_usd:null,has_office:false,closed:false,investors:[],...patch});
test('a published company joins its peer group with no list to update; closed ones stay out',()=>{
  const base=[make('subject'),make('one'),make('closed',{closed:true}),make('other',{category:'Pets'})];
  assert.equal(peerGroup('subject',base)?.views.find(v=>v.match==='category'&&v.place==='india')?.count,1);
  assert.equal(peerGroup('subject',[...base,make('newcomer')])?.views.find(v=>v.match==='category'&&v.place==='india')?.count,2);
  assert.equal(peerGroup('subject',[make('subject',{category:null})]),null);
});
test('a company without recorded funding is never ranked, and thin groups start wider without a median',()=>{
  const peers=[make('subject'),make('a',{funding_usd:'100'}),make('b',{funding_usd:'300',cities:['Delhi']}),make('c',{category:'Insurance'})];
  const group=peerGroup('subject',peers)!,india=group.views.find(v=>v.match==='category'&&v.place==='india')!;
  assert.equal(india.funding.rank,null);assert.equal(india.funding.total_usd,'400');assert.equal(india.funding.median_usd,null);assert.equal(group.initial,'group');
  assert.equal(group.views.find(v=>v.match==='category'&&v.place==='city')?.count,1);
  const ranked=peerGroup('a',peers)!.views[0].funding;assert.deepEqual([ranked.rank,ranked.ranked_of],[2,2]);
});
test('stages use the latest stated round, and a pre-series round is not counted as the series',()=>{
  assert.equal(peerStage([{stage:'Seed',announced_on:'2024-01-01'},{stage:'Series-A',announced_on:'2025-01-01'}]),'Series A');
  assert.equal(peerStage([{stage:'Pre-Series B',announced_on:'2025-01-01'}]),'Series A');assert.equal(peerStage([{stage:'Pre- Series A',announced_on:null}]),'Pre-Series A');
  assert.equal(peerStage([{stage:'Debt',announced_on:'2025-01-01'}]),null);
});
test('the category filter used by the panel links is accepted',()=>{
  assert.equal(parseFilterRules(JSON.stringify({mode:'all',rules:[{field:'category',op:'any_of',value:['Lending & credit']}]})).error,undefined);
});
