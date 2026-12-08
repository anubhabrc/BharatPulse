"""HV6 (Hydrogen investor portfolio crawl, 8 Dec 2026) -> portfolio-captures.json sources.
Usage: python3 scripts/import-hv6-portfolios.py <review-team>/incoming/hydrogen/HV6-2026-12-08/HV6-results.jsonl data/investors.json > hv6-sources.json
then replace the hv6-* sources in data/investor-sources/portfolio-captures.json and run npm run investors:build.
Keeps only firms whose site was confirmed as the firm (site_is_firm=yes) and items from portfolio LIST pages on the firm's own site.
Drops: items from portfolio detail pages (/portfolio/<company>: they list people and related companies), job boards (careers./jobs.),
news pages; logo-alt suffixes ('-logo'); UI words; duplicates. Foreign / global firms: the builder keeps only Indian companies (india_only)."""
import json,re,sys,collections as C
rows=[json.loads(l) for l in open(sys.argv[1]) if l.strip()]
INV={i['slug']:i for i in json.load(open(sys.argv[2]))['investors']}
INVNAMES={re.sub(r'[^a-z0-9]','',re.sub(r'\s+india$','',i['name'].lower())) for i in INV.values()}   # another investor named on the page is a co-investor, not a portfolio company
LISTSEG=('portfolio','portfolio-listing','companies','startups','investments','portfolio.html','deep-tech-venture-capital-fund','india','about')
UI=re.compile(r'^(view|load|see|read|show|more|all|next|previous|prev|back|home|portfolio|companies|startups|filter|sector|stage|search|menu|close|logo|image|icon|\d+)( (all|more|portfolio|companies|details|story))?$',re.I)
def listpage(u):
  m=re.match(r'https?://([^/]+)(/[^?#]*)?',u); host,path=m.group(1).lower(),(m.group(2) or '/').strip('/')
  if re.match(r'(careers|jobs)\.',host) or re.search(r'(^|/)(jobs?|news|blog|press|insights)(/|$)',path): return False
  segs=[s for s in path.split('/') if s]
  if len(segs)==0: return True                       # homepage logo strip
  if len(segs)==1: return True                       # /portfolio, /companies, /startups ...
  return segs[-1] in('india',) or (segs[0] in('portfolio','investments') and segs[-1] in('portfolio','investments'))
LABEL={'active','exited','exits','current','fabless','semiconductor','semiconductors','saas','fintech','healthtech','edtech','consumer','enterprise','deeptech','deep','tech','b2b','d2c','climate','ai','all','sector','sectors','fund','i','ii','iii','iv','healthcare','health','cybersecurity','faq','mobility','agritech','agri','fintechs','financial','services','industrial','robotics','space','energy','software','infrastructure','consumer-tech','commerce','media','gaming','retail','others','other','spotlight','featured','new','portfolio','companies','backed','acquired','ipo','vertical','marketplaces','marketplace','developer','life','sciences','automotive','quantum','cryptography','communication','artificial','intelligence','smart','manufacturing','spacetech','cloud','infra','analytics','vision','ev','technology','ops','pathology','hr','generative','data','logistics','marketing','platform','defence','powered','itsm','conversational','biotech','infrastructure','security','devtools','climatetech','web3','education','aerospace','surveillance','undisclosed'}
def clean(n):
  n=re.sub(r'\s+featured (photo|image)$','',n.strip(),flags=re.I)
  n=re.sub(r'\s*[–—-]\s*[^–—-]*portfolio company$','',n,flags=re.I)
  n=re.sub(r'[\s_-]*(logo|vendor-logo-white|-white)$','',n,flags=re.I).strip(' -–|')
  if all(w in LABEL for w in re.findall(r'[a-z]+',n.lower())): return ''   # sector/status filter labels, e.g. 'FABLESS SEMICONDUCTOR', 'EXITED'
  return re.sub(r'\s+',' ',n)
INDIAPAGE=re.compile(r'^https?://(india\.|[^/]*\.in/)|/india(/|$)|[?&]regions?=india')   # an India-specific portfolio page needs no India filter
# Card text that is not a company name (Codex review 8 Dec: Avaana card descriptions, Unicorn India Ventures fund + nav links).
FUNCW=re.compile(r'\b(for|of|with|and|from|to|in|through|via|across|on)\b')
def descriptive(n):
  w=n.split(); low=[x for x in w[1:] if x[:1].islower() and not FUNCW.fullmatch(x)]   # lowercase content words after the first
  if len(w)>=3 and re.match(r'^[A-Z][a-z]+ing$',w[0]) and low: return True        # 'Enabling EV adoption', 'Redefining food with ...' (not 'Nothing Before Coffee')
  return len(w)>=3 and len(low)>=max(2,len(w)//2)                                   # sentence-case taglines; brand names are title case ('MoM (Meal of the Moment)')
FUND=re.compile(r'\bfund\b',re.I)                                                    # the firm's own funds ('IITM Unicorn Frontier Fund I')
NAV={'the firm','our team','team','media & press','media','press','contact','contact us','submit a pitch','submit your pitch','lp enquiries','lp login',
     'investor login','partner login','resources','faq','faqs','careers','blog','news','insights','about','about us','work with us','apply','apply now',
     'privacy & policy','privacy policy','terms & conditions','terms of use','disclaimer','editorial policy','youtube'}
JUNK=re.compile(r'^founded \d{4}\b|^[0-9a-f]{8}[ -][0-9a-f]{4}[ -][0-9a-f]{4}|\bfounder$|^(EXITED|ACTIVE|ACQUIRED|IPO)\s+[A-Z &]+$|opens a new tab|^(nasdaq|nyse|nse|bse):|why we invested|^[^\w(&]',re.I)   # card metadata, image ids, founder-photo alt text, status+sector labels
# Rows checked live by Claude (8 Dec) and found not to be portfolio companies.
# Co-investor sections, cut from their first name to the end of that page (Codex review 8 Dec, PR #1 at 8ab392e). Antler India's homepage
# follows its 11 portfolio logos with a strip headed 'Antler portfolio companies raise further capital from leading VCs' (Accel, PeakXV,
# Kalaari ... BEENEXT, DeVC, Global Founders Capital): follow-on investors, not Antler's portfolio. Per firm and per page on purpose:
# a generic 'first investor name starts a section' rule would cut hundreds of real companies whose names match an investor (tested).
COINV_START={'antler-india':('https://india.antler.co/','Accel')}
MANUAL_DROP={'blume-ventures':('Reliance Industries Limited',),'unicorn-india-ventures':('Founders Forge',)}   # Founders Forge: the firm's programme (footer link)   # acquirer of NowFloats, recorded from the 'Acquired by' line
out=[];stats=C.Counter()
for r in rows:
  if r['site_is_firm']!='yes' or not r['items']: stats['firm_skipped']+=1; continue
  inv=INV.get(r['investor_slug']); assert inv,r['investor_slug']
  seen=set();keep=[]
  # Exit cards ('Acquired by Reliance Retail') sometimes put the ACQUIRER in the name field: drop names that the firm's own tags call an acquirer.
  ACQ={m.lower() for it in r['items'] for k in('sector','status','stage') for m in re.findall(r'(?:acquired by|part of|merged (?:with|into))\s+(.+)',it.get(k) or '',re.I)}
  cut=COINV_START.get(r['investor_slug']); in_coinv=False
  for it in r['items']:
    if cut and it['source_page']==cut[0] and it['name'].strip()==cut[1]: in_coinv=True
    if in_coinv and it['source_page']==cut[0]: stats['dropped_coinvestor_section']+=1; continue
    if it['name'].strip() in MANUAL_DROP.get(r['investor_slug'],()): stats['dropped_manual']+=1; continue
    if it['name'].strip().lower() in ACQ: stats['dropped_acquirer_name']+=1; continue
    if not listpage(it['source_page']): stats['dropped_detail_or_jobs_page']+=1; continue
    n=clean(it['name'])
    if len(n)<2 or UI.match(n) or n.lower() in NAV: stats['dropped_ui_text']+=1; continue
    if descriptive(n): stats['dropped_description_text']+=1; continue
    if re.sub(r'[^a-z0-9]','',n.lower()) in INVNAMES: stats['dropped_investor_name']+=1; continue
    if n.endswith(':') or JUNK.search(n) or re.match(r'^(EXITED|ACTIVE|ACQUIRED|IPO)\s+[A-Z0-9][A-Z0-9 &]+$',n) or re.fullmatch(r'[A-Z]{1,2}',n): stats['dropped_card_metadata']+=1; continue
    if FUND.search(n): stats['dropped_fund_name']+=1; continue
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
  PERSONLIKE=re.compile(r'^[A-Z][a-z]+(?:[A-Z][a-z]*){1,3}$')
  # A long unbroken run of run-together names without a website (Prime: 'SharadSenSharma', 'NavneetRastogi', ... ~40 in a row) is a
  # founder/team photo grid, not portfolio cards. Person names are never published. Single CamelCase brands (BlackBuck) are kept.
  run=[];best=[]
  for x in keep:
    if not x.get('website') and PERSONLIKE.match(x['name']): run.append(x)
    else:
      if len(run)>len(best): best=run
      run=[]
  if len(run)>len(best): best=run
  if len(best)>=10:
    drop={id(x) for x in best}; keep=[x for x in keep if id(x) not in drop]; stats['dropped_person_grid']+=len(best)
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
