import test from 'node:test';
import assert from 'node:assert/strict';
import raw from '../data/bwm-archive.json';
import reviews from '../data/company-identity-review.json';
import {applyIdentityReviews} from '../src/domain/company-identity';
import type {ArchiveSnapshot} from '../src/domain/notion-archive';
import {publishedCompanyLogo} from '../src/domain/company-logo';

test('the Bengaluru Spense keeps its funding rounds and drops the unrelated dealership logo',()=>{
  const archive=raw as ArchiveSnapshot;
  const original=archive.companies.find(company=>company.slug==='spense')!;
  const reviewed=applyIdentityReviews(archive,reviews.records).companies.find(company=>company.slug==='spense')!;
  assert.equal(original.website_url,'https://spense.no/');
  assert.equal(reviewed.website_url,'https://spense.tech/');
  assert.equal(reviewed.rounds,original.rounds);
  assert.equal(publishedCompanyLogo('spense'),undefined);
  assert.ok(publishedCompanyLogo('id-fresh-food'));
});
