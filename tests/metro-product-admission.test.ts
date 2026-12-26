import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {directoryEntrySchema} from '../src/domain/directory-profile';

const all=JSON.parse(readFileSync('data/company-directory.json','utf8')).companies;
const sample=()=>structuredClone(all.find((c:{admission:{basis:string}})=>c.admission.basis==='metro_product_in_use'));

test('the Delhi NCR and Mumbai product rule needs a metro address and a public sign of real use',()=>{
  assert.ok(directoryEntrySchema.safeParse(sample()).success);
  const elsewhere=sample();elsewhere.india_presence.cities=['Pune'];
  assert.equal(directoryEntrySchema.safeParse(elsewhere).success,false);
  const noSign=sample();for(const e of noSign.evidence)e.note=e.note.replace('Public sign of real use:','Listing found:');
  assert.equal(directoryEntrySchema.safeParse(noSign).success,false);
  const noAddress=sample();noAddress.india_presence.source_url='https://example.com/other';
  assert.equal(directoryEntrySchema.safeParse(noAddress).success,false);
});
test('the older established-product rule still needs two independent publishers',()=>{
  const old=sample();old.admission.basis='established_product';
  assert.equal(directoryEntrySchema.safeParse(old).success,false);
});
