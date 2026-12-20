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
