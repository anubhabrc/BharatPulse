import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildSearchDoc,parseQuery,rankSearch,scoreSearch,WEIGHT} from '../src/domain/search';
import {suggestCompanies} from '../src/domain/company-search';
import {companyFiltersSchema,filterArchiveRows} from '../src/domain/archive-queries';
import {composeCatalog} from '../src/domain/catalog';
import {parseDirectoryEntries} from '../src/domain/directory-profile';
import type {ArchiveSnapshot} from '../src/domain/notion-archive';
import directory from '../data/company-directory.json';

const catalog=composeCatalog(JSON.parse(await readFile('data/bwm-archive.json','utf8')) as ArchiveSnapshot,parseDirectoryEntries(directory.companies));
const search=(q:string,extra={})=>filterArchiveRows(catalog,companyFiltersSchema.parse({q,...extra}));

// A parent company found through any of its brands (owner rule #98: brands that are not separate companies live on the parent).
const infoEdge={slug:'info-edge',name:'Info Edge',aliases:['Naukri','99acres','Jeevansathi','Shiksha','Info Edge (India) Limited'],sector:'Internet classifieds',city:'Noida'};
const others=[{slug:'zepto',name:'Zepto',sector:'Quick commerce'},{slug:'naukri-clone',name:'Nauka Labs'}];

test('a brand finds its parent company, and the suggestion says which brand matched',()=>{
  const [first]=suggestCompanies([...others,infoEdge],'naukri');
  assert.equal(first.slug,'info-edge');assert.equal(first.via,'Naukri');
  assert.equal(suggestCompanies([...others,infoEdge],'99 acres')[0]?.slug,'info-edge');
  assert.equal(suggestCompanies([...others,infoEdge],'jeevansathi')[0]?.via,'Jeevansathi');
});

test('small typos still find the company',()=>{
  assert.equal(suggestCompanies([...others,infoEdge],'jeevansaathi')[0]?.slug,'info-edge');
  assert.equal(search('razorpy')[0]?.slug,'razorpay');
});

test('a search by what a company does uses synonyms, not only names',()=>{
  const doc=buildSearchDoc([{text:'Acme Talent',weight:WEIGHT.name},{text:'Runs an online recruitment platform for employers.',weight:WEIGHT.description}]);
  assert.ok(scoreSearch(doc,parseQuery('jobs portal'),0.5));
  assert.ok(scoreSearch(doc,parseQuery('hiring startups')));
  assert.equal(scoreSearch(doc,parseQuery('crypto exchange')),null);
});

test('city names and their old names mean the same place',()=>{
  const doc=buildSearchDoc([{text:'Payments Co',weight:WEIGHT.name},{text:'Fintech',weight:WEIGHT.sector},{text:'Bengaluru',weight:WEIGHT.place}]);
  assert.ok(scoreSearch(doc,parseQuery('fintech in bangalore')));
  assert.ok(scoreSearch(doc,parseQuery('payments startups bengaluru')));
});

test('names outrank descriptions, and a partial match is shown when nothing matches every word',()=>{
  const items=[{n:'Shield',d:'Insurance for gadgets'},{n:'Policy Shield Insurance',d:'Covers phones'}];
  const ranked=rankSearch(items,item=>buildSearchDoc([{text:item.n,weight:WEIGHT.name},{text:item.d,weight:WEIGHT.description}]),'insurance');
  assert.equal(ranked[0].item.n,'Policy Shield Insurance');
  const loose=rankSearch(items,item=>buildSearchDoc([{text:item.n,weight:WEIGHT.name},{text:item.d,weight:WEIGHT.description}]),'shield zebra unicorn');
  assert.deepEqual(loose,[]);
  const partial=rankSearch(items,item=>buildSearchDoc([{text:item.n,weight:WEIGHT.name},{text:item.d,weight:WEIGHT.description}]),'policy shield gadgets');
  assert.ok(partial.length>0);
});

test('directory search ranks the exact company first and still finds founders and descriptions',()=>{
  assert.equal(search('Razorpay')[0]?.slug,'razorpay');
  assert.ok(search('grocery delivery').some(row=>row.slug==='zepto'));
  assert.equal(search('zzqxv qqzv').length,0);
  const founderDoc=buildSearchDoc([{text:'Zepto',weight:WEIGHT.name},{text:'Aadit Palicha',weight:WEIGHT.founder},{text:'Kiranakart Technologies Private Limited',weight:WEIGHT.legal,label:'Kiranakart Technologies Private Limited'}]);
  assert.ok(scoreSearch(founderDoc,parseQuery('aadit palicha')));
  assert.equal(scoreSearch(founderDoc,parseQuery('kiranakart'))?.label,'Kiranakart Technologies Private Limited');
});
