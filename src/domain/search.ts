/**
 * Shared relevance search for every page that searches company or investor data (directory, map, suggestions, VCs).
 * Matches names, brands/aliases, legal names, domains, founders, sectors, what a company does and where it is, with
 * synonyms ("jobs" finds recruitment platforms), tolerance for small typos, and ranking by where the match happened.
 * Pure and dependency-free so it runs on the server and in the browser.
 */
export interface SearchField {text:string|null|undefined;weight:number;label?:string}
export interface SearchDoc {tokens:Map<string,{weight:number;label?:string}>;compact:{text:string;weight:number;label?:string}[];full:string}
export interface ParsedQuery {terms:string[][];compact:string;raw:string}
export interface SearchHit {score:number;matched:number;of:number;label?:string}

export const WEIGHT={name:10,alias:9,legal:8,domain:7,founder:6,sector:5,tag:4,description:3,place:3,other:2} as const;

export function normalizeText(value:string|null|undefined):string {
  return (value??'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLocaleLowerCase('en')
    .replace(/&/g,' and ').replace(/['’`]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
const stem=(token:string)=>token.length>4&&token.endsWith('ies')?token.slice(0,-3)+'y':token.length>4&&token.endsWith('es')&&/(ss|sh|ch|x|z)es$/.test(token)?token.slice(0,-2):token.length>3&&token.endsWith('s')&&!token.endsWith('ss')?token.slice(0,-1):token;
export const tokenize=(value:string|null|undefined)=>normalizeText(value).split(' ').filter(Boolean);

const STOP=new Set(['a','an','the','and','or','of','for','in','on','at','to','with','by','near','based','startup','startups','company','companies','firm','firms','india','indian','pvt','private','ltd','limited','llp','inc','app','apps','that','which','who','do','does','is','are','me','show','find','list','all','some','top','best','new']);

/** Groups of words people use for the same thing. A query term matches any member of its groups. */
const GROUPS:string[][]=[
  ['job','jobs','recruitment','recruiting','recruiter','hiring','hire','career','careers','staffing','talent','employment','naukri'],
  ['fintech','payment','payments','lending','loan','loans','credit','banking','bank','finance','financial','wealth','investing','investment','insurance','insurtech','neobank','upi'],
  ['edtech','education','learning','course','courses','tutoring','tuition','school','student','students','exam','exams','coaching','upskilling'],
  ['healthtech','health','healthcare','medical','medtech','clinic','hospital','doctor','doctors','diagnostic','diagnostics','pharmacy','medicine','medicines','wellness','therapy'],
  ['ev','electric vehicle','electric vehicles','electric','battery','batteries','charging','charger'],
  ['ai','artificial intelligence','machine learning','ml','genai','llm','deep learning','agent','agents','agentic'],
  ['saas','software','b2b software','enterprise software','platform'],
  ['d2c','dtc','direct to consumer','consumer brand'],
  ['real estate','realty','property','properties','proptech','home','homes','housing','rent','rental','rentals','flat','flats'],
  ['matrimony','matrimonial','marriage','wedding','weddings','shaadi'],
  ['food','foodtech','restaurant','restaurants','cafe','kitchen','cloud kitchen','meal','meals','snack','snacks','beverage','beverages','drink','drinks'],
  ['grocery','groceries','quick commerce','qcommerce','instant delivery'],
  ['logistics','shipping','courier','supply chain','freight','fleet','delivery','deliveries','warehouse','warehousing'],
  ['agritech','agriculture','agri','farm','farms','farmer','farmers','farming','dairy','crop','crops'],
  ['gaming','game','games','esports'],
  ['spacetech','space','satellite','satellites','rocket','rockets','launch vehicle'],
  ['aerospace','drone','drones','uav','defence','defense','aviation'],
  ['cybersecurity','cyber security','security','infosec','fraud'],
  ['ecommerce','e commerce','marketplace','online store','shopping','retail'],
  ['climate','climatetech','cleantech','sustainability','sustainable','carbon','renewable','solar','clean energy','recycling','waste'],
  ['hrtech','hr','payroll','workforce','employee','employees','benefits'],
  ['travel','traveltech','trip','trips','tour','tours','holiday','holidays','hotel','hotels','flight','flights','booking'],
  ['beauty','skincare','skin care','cosmetic','cosmetics','makeup','haircare','personal care','grooming'],
  ['fashion','apparel','clothing','clothes','footwear','shoes','ethnic wear','jewellery','jewelry'],
  ['crypto','cryptocurrency','blockchain','web3','bitcoin'],
  ['legaltech','legal','law','lawyer','lawyers','contract','contracts','compliance'],
  ['media','news','content','entertainment','ott','video','videos','music','podcast','creator','creators'],
  ['mobility','cab','cabs','taxi','ride','rides','bike','bikes','scooter','scooters','transport','commute'],
  ['robotics','robot','robots','automation','industrial automation'],
  ['semiconductor','semiconductors','chip','chips','silicon','vlsi'],
  ['biotech','biotechnology','life sciences','pharma','pharmaceutical','drug','drugs','genomics'],
  ['iot','internet of things','sensor','sensors','hardware','devices'],
  ['marketing','martech','advertising','ads','adtech','influencer','influencers'],
  ['analytics','data','data analytics','business intelligence','bi'],
  ['manufacturing','manufacturer','factory','factories','industrial'],
  ['pet','pets','petcare','pet care'],
  ['kids','children','child','baby','babies','parenting'],
  ['social','community','dating','networking'],
  // places: city names people use for the same metro
  ['bengaluru','bangalore','blr'],['gurugram','gurgaon','ggn'],['mumbai','bombay'],['kolkata','calcutta'],['chennai','madras'],
  ['delhi ncr','ncr','delhi','new delhi','noida','gurugram','gurgaon','ghaziabad','faridabad'],['mumbai mmr','mmr','mumbai','thane','navi mumbai'],
];
const SYN=new Map<string,Set<string>>();
for(const group of GROUPS)for(const word of group){const n=normalizeText(word);const set=SYN.get(n)??new Set<string>();for(const other of group)set.add(normalizeText(other));SYN.set(n,set);}

function editDistanceAtMost(a:string,b:string,max:number):boolean {
  if(Math.abs(a.length-b.length)>max)return false;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const cur=[i];let best=i;
    for(let j=1;j<=b.length;j++){const v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));cur.push(v);if(v<best)best=v;}
    if(best>max)return false;prev=cur;
  }
  return prev[b.length]<=max;
}

export function buildSearchDoc(fields:SearchField[]):SearchDoc {
  const tokens=new Map<string,{weight:number;label?:string}>(),compact:SearchDoc['compact']=[],full:string[]=[];
  for(const field of fields){
    const text=normalizeText(field.text);if(!text)continue;full.push(text);
    for(const raw of text.split(' ')){for(const token of new Set([raw,stem(raw)])){const prev=tokens.get(token);if(!prev||prev.weight<field.weight)tokens.set(token,{weight:field.weight,label:field.label});}}
    if(field.weight>=WEIGHT.domain)compact.push({text:text.replace(/ /g,''),weight:field.weight,label:field.label});
  }
  return {tokens,compact,full:` ${full.join(' | ')} `};
}

export function parseQuery(query:string):ParsedQuery {
  const words=tokenize(query),kept=words.filter(word=>!STOP.has(word)),use=kept.length?kept:words;
  const terms:string[][]=[];
  for(let i=0;i<use.length;i++){
    const two=i+1<use.length?`${use[i]} ${use[i+1]}`:'';
    if(two&&SYN.has(two)){terms.push([...new Set([two,...SYN.get(two)!])]);i++;continue;}
    const word=use[i],base=stem(word);
    terms.push([...new Set([word,base,...SYN.get(word)??[],...SYN.get(base)??[]])]);
  }
  return {terms,compact:normalizeText(query).replace(/ /g,''),raw:normalizeText(query)};
}

function termScore(doc:SearchDoc,alts:string[]):{score:number;label?:string} {
  let best={score:0,label:undefined as string|undefined};
  const own=alts[0];
  alts.forEach((alt,index)=>{
    const factor=index===0?1:0.6; // the user's own word beats a synonym
    if(alt.includes(' ')){if(doc.full.includes(` ${alt} `)&&WEIGHT.description*factor>best.score)best={score:WEIGHT.description*factor,label:undefined};return;}
    const exact=doc.tokens.get(alt);
    if(exact&&exact.weight*factor>best.score)best={score:exact.weight*factor,label:exact.label};
    if(index>0)return;
    for(const [token,meta] of doc.tokens){
      if(meta.weight*0.85<=best.score)continue;
      if(token.length>alt.length&&token.startsWith(alt)&&(alt.length>=3||meta.weight>=WEIGHT.alias)){best={score:meta.weight*0.85,label:meta.label};continue;}
      if(alt.length>=3&&meta.weight>=WEIGHT.alias&&meta.weight*0.6>best.score&&token.includes(alt)){best={score:meta.weight*0.6,label:meta.label};continue;}
      const max=own.length>=8?2:own.length>=5?1:0;
      if(max&&meta.weight*0.7>best.score&&editDistanceAtMost(alt,token,max))best={score:meta.weight*0.7,label:meta.label};
    }
  });
  return best;
}

/** Score a document for a query; null when it does not match. `minShare` < 1 allows partial matches (used as a fallback). */
export function scoreSearch(doc:SearchDoc,query:ParsedQuery,minShare=1):SearchHit|null {
  if(!query.terms.length)return {score:0,matched:0,of:0};
  let score=0,matched=0,label:string|undefined;
  for(const alts of query.terms){const hit=termScore(doc,alts);if(hit.score>0){matched++;score+=hit.score;label??=hit.label;}}
  // the whole query as one word: "99acres", "info edge" written as "infoedge", "zepto now"
  if(query.compact.length>=3)for(const field of doc.compact){
    if(field.text===query.compact){score+=field.weight*3;label??=field.label;matched=query.terms.length;break;}
    if(field.text.startsWith(query.compact)){score+=field.weight*1.5;label??=field.label;matched=Math.max(matched,query.terms.length);}
  }
  if(query.raw&&doc.full.includes(` ${query.raw} `))score+=4;
  if(matched<Math.ceil(query.terms.length*minShare)||matched===0)return null;
  return {score:score*(matched/query.terms.length),matched,of:query.terms.length,label};
}

/** Rank items by a query: every term must match; if nothing does, fall back to items matching most terms. */
export function rankSearch<T>(items:T[],docOf:(item:T)=>SearchDoc,query:string):{item:T;hit:SearchHit}[] {
  const parsed=parseQuery(query);
  if(!parsed.terms.length)return items.map(item=>({item,hit:{score:0,matched:0,of:0}}));
  const score=(share:number)=>items.flatMap(item=>{const hit=scoreSearch(docOf(item),parsed,share);return hit?[{item,hit}]:[];});
  let hits=score(1);
  if(!hits.length&&parsed.terms.length>1)hits=score(0.6);
  return hits.sort((a,b)=>b.hit.score-a.hit.score);
}
