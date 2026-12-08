"""HV6 (Hydrogen investor portfolio crawl, 8 Dec 2026) -> portfolio-captures.json sources.
Usage: python3 scripts/import-hv6-portfolios.py <review-team>/incoming/hydrogen/HV6-2026-12-08/HV6-results.jsonl data/investors.json > hv6-sources.json
then replace the hv6-* sources in data/investor-sources/portfolio-captures.json and run npm run investors:build.
Keeps only firms whose site was confirmed as the firm (site_is_firm=yes) and items from portfolio LIST pages on the firm's own site.
Drops: items from portfolio detail pages (/portfolio/<company>: they list people and related companies), job boards (careers./jobs.),
news pages; logo-alt suffixes ('-logo'); UI words; duplicates. Foreign / global firms: the builder keeps only Indian companies (india_only)."""
import json,re,sys,collections as C
rows=[json.loads(l) for l in open(sys.argv[1]) if l.strip()]
INV={i['slug']:i for i in json.load(open(sys.argv[2]))['investors']}
LISTSEG=('portfolio','portfolio-listing','companies','startups','investments','portfolio.html','deep-tech-venture-capital-fund','india','about')
UI=re.compile(r'^(view|load|see|read|show|more|all|next|previous|prev|back|home|portfolio|companies|startups|filter|sector|stage|search|menu|close|logo|image|icon|\d+)( (all|more|portfolio|companies|details|story))?$',re.I)
def listpage(u):
  m=re.match(r'https?://([^/]+)(/[^?#]*)?',u); host,path=m.group(1).lower(),(m.group(2) or '/').strip('/')
  if re.match(r'(careers|jobs)\.',host) or re.search(r'(^|/)(jobs?|news|blog|press|insights)(/|$)',path): return False
  segs=[s for s in path.split('/') if s]
  if len(segs)==0: return True                       # homepage logo strip
  if len(segs)==1: return True                       # /portfolio, /companies, /startups ...
  return segs[-1] in('india',) or (segs[0] in('portfolio','investments') and segs[-1] in('portfolio','investments'))
LABEL={'active','exited','exits','current','fabless','semiconductor','semiconductors','saas','fintech','healthtech','edtech','consumer','enterprise','deeptech','deep','tech','b2b','d2c','climate','ai','all','sector','sectors','fund','i','ii','iii','iv','healthcare','health','cybersecurity','faq','mobility','agritech','agri','fintechs','financial','services','industrial','robotics','space','energy','software','infrastructure','consumer-tech','commerce','media','gaming','retail','others','other','spotlight','featured','new','portfolio','companies','backed','acquired','ipo','vertical','marketplaces','marketplace','developer','life','sciences','automotive','quantum','cryptography','communication','artificial','intelligence','smart','manufacturing','spacetech','cloud','infra','analytics','vision','ev','technology','ops','pathology','hr','generative','data','logistics','marketing','platform','defence','powered','itsm','conversational','biotech','infrastructure','security','devtools','climatetech','web3'}
def clean(n):
  n=re.sub(r'\s+featured (photo|image)$','',n.strip(),flags=re.I)
  n=re.sub(r'\s*[–—-]\s*[^–—-]*portfolio company$','',n,flags=re.I)
  n=re.sub(r'[\s_-]*(logo|vendor-logo-white|-white)$','',n,flags=re.I).strip(' -–|')
  if all(w in LABEL for w in re.findall(r'[a-z]+',n.lower())): return ''   # sector/status filter labels, e.g. 'FABLESS SEMICONDUCTOR', 'EXITED'
  return re.sub(r'\s+',' ',n)
INDIAPAGE=re.compile(r'^https?://(india\.|[^/]*\.in/)|/india(/|$)|[?&]regions?=india')   # an India-specific portfolio page needs no India filter
# Rows checked live by Claude (8 Dec) and found not to be portfolio companies.
MANUAL_DROP={'blume-ventures':('Reliance Industries Limited',)}   # acquirer of NowFloats, recorded from the 'Acquired by' line
out=[];stats=C.Counter()
for r in rows:
  if r['site_is_firm']!='yes' or not r['items']: stats['firm_skipped']+=1; continue
  inv=INV.get(r['investor_slug']); assert inv,r['investor_slug']
  seen=set();keep=[]
  # Exit cards ('Acquired by Reliance Retail') sometimes put the ACQUIRER in the name field: drop names that the firm's own tags call an acquirer.
  ACQ={m.lower() for it in r['items'] for k in('sector','status','stage') for m in re.findall(r'(?:acquired by|part of|merged (?:with|into))\s+(.+)',it.get(k) or '',re.I)}
  for it in r['items']:
    if it['name'].strip() in MANUAL_DROP.get(r['investor_slug'],()): stats['dropped_manual']+=1; continue
    if it['name'].strip().lower() in ACQ: stats['dropped_acquirer_name']+=1; continue
    if not listpage(it['source_page']): stats['dropped_detail_or_jobs_page']+=1; continue
    n=clean(it['name'])
    if len(n)<2 or UI.match(n): stats['dropped_ui_text']+=1; continue
    if n.lower() in seen: stats['dropped_duplicate']+=1; continue
    seen.add(n.lower())
    part=re.match(r'^(.*?)\s*\((part of [^)]+)\)$',n,re.I)
    if part: n=part.group(1)
    row={'name':n,'source_url':it['source_page']}
    if part: row['status']=part.group(2)[:60]
    if it.get('company_url'): row['website']=it['company_url']
    for k in('year','status','location'):
      if it.get(k) and k not in row: row[k]=str(it[k])[:60]
    keep.append(row)
  stats['kept']+=len(keep)
  if not keep: continue
  pages=sorted({x['source_url'] for x in keep})
  glob=inv['origin'] in('foreign','global_with_india_team')
  if glob:
    for x in keep:
      if INDIAPAGE.search(x['source_url']): x['india_list']=True   # listed on the firm's India page: Indian by the firm's own grouping
  out.append({'id':'hv6-'+r['investor_slug'],'investor':r['investor_slug'],'list_url':pages[0] if len(pages)==1 else r['final_url'],'captured_on':'2026-12-08',
    'method':'Hydrogen bounded crawl (HV6) of the firm\'s own portfolio pages; company names and card tags only; detail pages and job boards excluded',
    **({'india_only':True} if glob else {}),'rows':keep})
json.dump({'sources':out,'stats':dict(stats)},sys.stdout,indent=1,ensure_ascii=False)
