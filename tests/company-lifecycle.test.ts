import test from 'node:test';
import assert from 'node:assert/strict';
import {companyFiltersSchema,filterArchiveRows} from '../src/domain/archive-queries';
import {companyLifecycle,formatLifecycleDate} from '../src/domain/company-lifecycle';
import type {ArchiveCompany,ArchiveSnapshot} from '../src/domain/notion-archive';
import archive from '../data/bwm-archive.json';
import reviewed from '../data/company-lifecycle.json';

const company=(slug:string):ArchiveCompany=>({...archive.companies[0] as ArchiveCompany,slug,brand_name:slug,city:'Bengaluru',rounds:[]});
const sample=[
  company('lotuspay'),company('juspay'),company('amnic'),company('dunzo'),company('docsapp'),company('medibuddy'),
];

test('operating status filters distinguish assets, acquired companies, merger and shutdown',()=>{
  const data={
    deals:reviewed.deals.filter(row=>['lotuspay','amnic'].includes(row.company.slug??'')||row.company.name==='DocsApp')
      .map(row=>row.company.name==='DocsApp'?{...row,company:{...row.company,slug:'docsapp'}}:row),
    closures:reviewed.closures.filter(row=>row.company.slug==='dunzo'),
  };
  const history=companyLifecycle(sample,data);
  const snapshot={...archive,companies:sample.map(row=>({...row,lifecycle:history.get(row.slug)}))} as ArchiveSnapshot;
  const find=(status:string)=>filterArchiveRows(snapshot,companyFiltersSchema.parse({city:'Bengaluru',status})).map(row=>row.slug);
  assert.deepEqual(find('active'),['juspay','medibuddy']);
  assert.deepEqual(find('acquired'),['lotuspay']);
  assert.deepEqual(find('product_acquired'),['amnic']);
  assert.deepEqual(find('merged'),['docsapp']);
  assert.deepEqual(find('shut_down'),['dunzo']);
  assert.equal(find('').length,sample.length);
  assert.equal(history.get('juspay')?.acquisitions[0].company.slug,'lotuspay');
  assert.equal(history.get('docsapp')?.deals[0].acquirer.slug,'medibuddy');
  assert.equal(history.get('medibuddy')?.acquisitions[0].confidence,'inferred_from_redirect');
  assert.equal(history.get('dunzo')?.closure?.date,'2025-01');
  assert.throws(()=>companyLifecycle(sample,{...data,deals:data.deals.map(row=>({...row,kind:'acquisition'}))}),/Redirect evidence supports a merger label only/);
});

test('evidence dates keep their supplied precision',()=>{
  assert.equal(formatLifecycleDate('2021'),'2021');
  assert.match(formatLifecycleDate('2025-01'),/^Jan\s+2025$/);
  assert.match(formatLifecycleDate('2020-11-23'),/^23\s+Nov\s+2020$/);
});

test('the sourced PicSee shutdown appears in product history without marking Billion Hearts shut down',()=>{
  const history=companyLifecycle([company('billion-hearts')],{deals:[],closures:[],product_closures:reviewed.product_closures});
  const row=history.get('billion-hearts');
  assert.equal(row?.status,null);
  assert.equal(row?.product_closures?.[0].product,'PicSee');
  assert.equal(row?.product_closures?.[0].date,'2026-07');
});

test('the owner is named only when it was checked, and majority stakes say so',()=>{
  const companies=[company('fynd'),company('nearbuy'),company('paytm'),company('lotuspay'),company('juspay')];
  const history=companyLifecycle(companies,{deals:reviewed.deals.filter(row=>['fynd','nearbuy','lotuspay'].includes(row.company.slug??'')),closures:[]});
  assert.equal(history.get('fynd')?.ownership,'Owned by Reliance Retail');
  assert.equal(history.get('nearbuy')?.ownership,'Majority owned by Paytm');
  assert.equal(history.get('lotuspay')?.status,'acquired');
  assert.equal(history.get('lotuspay')?.ownership,undefined);
  const snapshot={...archive,companies:companies.map(row=>({...row,lifecycle:history.get(row.slug)}))} as ArchiveSnapshot;
  const rows=filterArchiveRows(snapshot,companyFiltersSchema.parse({city:'Bengaluru',status:'acquired'}));
  assert.equal(rows.find(row=>row.slug==='fynd')?.ownership,'Owned by Reliance Retail');
});
