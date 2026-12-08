import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {freshnessCache,jobFreshnessBoundaries,jobSummary,type JobsSnapshot} from '../src/domain/jobs';
const snapshot=JSON.parse(readFileSync('data/jobs.json','utf8')) as JobsSnapshot;

test('cached job facts expire when a feed crosses the stale cutoff (Razorpay across 72 h)',()=>{
  const source=snapshot.sources.find(s=>s.company_slug==='razorpay');assert.ok(source?.last_success_at);
  const t=Date.parse(source.last_success_at),cutoff=t+snapshot.stale_after_hours*3600000;
  let builds=0;
  const india=freshnessCache(jobFreshnessBoundaries(snapshot),now=>{builds++;return jobSummary(snapshot,'razorpay',now)?.india??null;});
  const fresh=india(new Date(t+3600000));
  assert.equal(fresh,snapshot.items.filter(j=>j.company_slug==='razorpay'&&j.country==='IN').length);
  assert.equal(india(new Date(cutoff)),fresh,'exactly at the cutoff the feed is still fresh');
  assert.equal(builds,1,'no rebuild inside one freshness window');
  assert.equal(india(new Date(cutoff+1)),null,'one millisecond past the cutoff the cached facts must be stale');
  assert.equal(india(new Date(cutoff+86400000)),null);
  assert.equal(builds,2);
  assert.equal(india(new Date(t-1)),null,'a feed timestamped in the future is stale until then');
});
