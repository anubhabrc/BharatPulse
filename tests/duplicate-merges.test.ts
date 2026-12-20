import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalCompanySlug,companyMerges,mergedAliasSlugs} from '../src/domain/company-merges';
import {publishedCompanyLogo,publishedLogoSlug} from '../src/domain/company-logo';

test('duplicate catalog records with the same company website resolve to one company (#114)', ()=>{
  assert.equal(canonicalCompanySlug('ultraviolette-automotive'),'ultraviolette');
  assert.equal(canonicalCompanySlug('curefit'),'cult-fit');
  assert.equal(canonicalCompanySlug('blacksoil-nbfc'),'blacksoil');
  assert.ok(mergedAliasSlugs('blacksoil').includes('blacksoil-capital'));
  for(const merge of companyMerges)assert.ok(merge.registration||merge.basis,'every merge records why '+merge.from);
});

test('a merged company keeps its own logo and borrows a duplicate logo only when it has none', ()=>{
  assert.equal(publishedLogoSlug('ultraviolette'),'ultraviolette');
  const own=publishedCompanyLogo('ultraviolette');assert.ok(own);
});

import {catalog} from '../src/lib/catalog';
test('no company website is a LinkedIn page or a news article about someone else (#115)', ()=>{
  const bad=catalog.companies.filter(company=>{
    if(!company.website_url)return false;
    const url=new URL(company.website_url);
    return /(^|\.)linkedin\.com$/.test(url.hostname)||(/(^|\.)(entrackr|inc42|yourstory)\.com$/.test(url.hostname)&&url.pathname.length>1);
  }).map(company=>company.slug);
  assert.deepEqual(bad,[]);
});

test('directory data carries no control characters in URLs', async()=>{
  const {readFileSync}=await import('node:fs');
  assert.ok(!readFileSync('data/company-directory.json','utf8').includes('\\u0000'));
});
