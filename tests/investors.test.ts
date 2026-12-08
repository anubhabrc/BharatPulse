import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));
const sha=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex');
test('investor index is current and deterministic for the committed archive and captures',()=>{
  const before=sha('data/investors.json');
  execFileSync(process.execPath,['scripts/build-investors.mjs'],{stdio:'pipe'});
  assert.equal(sha('data/investors.json'),before,'data/investors.json is stale: run npm run investors:build');
});
test('investor records link only to catalog companies and keep sources for every claim',()=>{
  const data=read('data/investors.json'),archive=read('data/bwm-archive.json'),directory=read('data/company-directory.json');
  const slugs=new Set([...archive.companies.map((c:{slug:string})=>c.slug),...directory.companies.map((c:{slug:string})=>c.slug)]);
  const ids=new Set<string>();
  for(const i of data.investors){
    assert.ok(!ids.has(i.slug),`duplicate investor ${i.slug}`);ids.add(i.slug);
    assert.ok(['india','global_with_india_team','foreign','unknown'].includes(i.origin));
    assert.ok(i.origin_basis.length>10,`${i.slug} needs an origin basis`);
    for(const p of i.portfolio){
      if(p.company_slug)assert.ok(slugs.has(p.company_slug),`${i.slug}: unknown company ${p.company_slug}`);
      assert.ok(!/\[REDACTED/i.test(p.name));
      assert.ok(i.portfolio_sources.some((s:{id:string})=>s.id===p.source),`${i.slug}: portfolio row without a capture source`);
    }
    for(const d of i.deals){
      assert.ok(slugs.has(d.company_slug));
      assert.match(d.article_url,/^https:\/\//);
      assert.ok(['lead','participant'].includes(d.role));
    }
  }
  for(const [company,links] of Object.entries(data.by_company) as [string,{investor:string}[]][]){
    assert.ok(slugs.has(company));
    for(const link of links)assert.ok(ids.has(link.investor));
  }
});
test('shared platforms never establish a portfolio match',()=>{
  const data=read('data/investors.json');
  for(const i of data.investors)for(const p of i.portfolio)if(p.matched_by==='website'&&p.website)
    assert.doesNotMatch(new URL(p.website).hostname,/(linkedin|facebook|instagram|vercel\.app|notion\.site|google)\./);
});

test('a portfolio row is not linked by name when its website contradicts the catalog company (Ember AI vs Ember Cookware)',()=>{
  const index=read('data/investors.json'),archive=read('data/bwm-archive.json'),captures=read('data/investor-sources/portfolio-captures.json');
  const cookware=archive.companies.find((c:{slug:string})=>c.slug==='ember');
  assert.match(cookware.website_url,/embercookware\.com/,'fixture: the catalog Ember is the cookware brand');
  const row=captures.sources.find((s:{id:string})=>s.id==='nexus-portfolio').rows.find((r:{name:string})=>r.name==='Ember');
  assert.match(row.website,/embercopilot\.ai/,'fixture: Nexus lists Ember AI (embercopilot.ai)');
  assert.ok(!(index.by_company.ember??[]).some((l:{investor:string})=>l.investor==='nexus-venture-partners'),'Nexus must not appear on Ember Cookware');
  const nexus=index.investors.find((i:{slug:string})=>i.slug==='nexus-venture-partners');
  assert.equal(nexus.portfolio.find((p:{name:string})=>p.name==='Ember').company_slug,null);
  assert.ok(index.name_conflicts.some((c:{name:string;company_slug:string})=>c.name==='Ember'&&c.company_slug==='ember'));
});

test('round coverage counts distinct archive rounds with at least one resolved investor',()=>{
  const index=read('data/investors.json'),archive=read('data/bwm-archive.json');
  const dealUrls=new Set<string>(index.investors.flatMap((i:{deals:{article_url:string}[]})=>i.deals.map(d=>d.article_url)));
  let rounds=0,withInvestor=0;
  for(const c of archive.companies)for(const r of c.rounds){rounds++;if((r.article_urls??[]).some((u:string)=>dealUrls.has(u)))withInvestor++;}
  assert.equal(index.coverage.rounds,rounds);
  assert.equal(index.coverage.rounds_with_named_investor,withInvestor);
  assert.ok(withInvestor<index.coverage.headline_investor_phrases,'phrase count over-states coverage and must not be used as the metric');
  assert.ok(!readFileSync('app/vcs/page.tsx','utf8').includes('headline_investor_phrases/coverage.rounds'),'the page must show the resolved-round metric');
});
