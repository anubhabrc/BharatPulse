import {test} from 'node:test';
import assert from 'node:assert/strict';
import archiveData from '../data/bwm-archive.json';
import review from '../data/company-website-review.json';
import {applyWebsiteReviews,publicWebsiteLink} from '../src/domain/company-website';
import type {ArchiveSnapshot} from '../src/domain/notion-archive';

test('withdrawn domains have no public website URL and preserve the archive and funding events',()=>{
  const archive=archiveData as ArchiveSnapshot;
  const publicCatalog=applyWebsiteReviews(archive);
  const changed=publicCatalog.companies.filter(company=>company.website_status);
  assert.deepEqual(changed.map(company=>company.slug).sort(),review.records.map(row=>row.slug).sort());
  for(const company of changed){
    const original=archive.companies.find(row=>row.slug===company.slug)!;
    assert.equal(company.website_url,null);
    assert.equal(company.website_status,'domain_lost_2026-12-11');
    assert.ok(original.website_url);
    assert.equal(company.rounds,original.rounds);
  }
});

test('research and investor links suppress old host variants and allow independently verified replacements',()=>{
  assert.equal(publicWebsiteLink('https://www.mypickup.in'),null);
  assert.equal(publicWebsiteLink('http://site.oopar.club./about'),null);
  assert.equal(publicWebsiteLink('https://www.apclub.co.in/contact'),null);
  assert.equal(publicWebsiteLink('https://www.sukoonunlimited.com/'),null);
  assert.equal(publicWebsiteLink('https://example.org/'), 'https://example.org/');
  assert.equal(publicWebsiteLink('https://unrelated-oopar.club/'), 'https://unrelated-oopar.club/');
  assert.equal(publicWebsiteLink('https://user:pass@example.org/'),null);
});
