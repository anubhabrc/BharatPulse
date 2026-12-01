// Research staging only. No accepted-office or source-snapshot writes.
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const repositoryRoot=fileURLToPath(new URL('..',import.meta.url));

export function discoveryQueue(inventory,accepted,returns=[]){
  const located=new Set(accepted.map(o=>o.company_slug));
  const proposed=new Set(returns.filter(r=>r.status==='proposed').map(r=>r.company_slug));
  const returned=new Map(returns.map(r=>[r.company_slug,r]));
  return inventory.filter(c=>!located.has(c.company_slug)&&!proposed.has(c.company_slug)).map(c=>({
    company_slug:c.company_slug,brand_name:c.brand_name,website_url:c.website_url,
    query:`${c.brand_name} Bengaluru office address`.replace(/\s+/g,' ').trim(),
    supplier_status:returned.get(c.company_slug)?.status??null,
    assignment:'Existing Gemini/Codex assignments unchanged; this is supplementary discovery',
  }));
}

const clean=value=>String(value??'').replace(/\s+/g,' ').trim();
const publicUrl=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null;}catch{return null;}};
export function extractAddressLeads(capture){
  // Only concise address claims are retained, not search-page/article bodies or contacts.
  const text=String(capture.text??'');
  if(/unusual traffic|not a robot|before you continue to google|enable javascript|trouble accessing google search/i.test(text))
    return {status:'blocked',addresses:[],reason:'Search requires JavaScript, consent or a challenge; no bypass attempted'};
  const candidates=[...(capture.addresses??[]).map(address=>({address,kind:'google_business_panel',source_url:capture.url}))];
  for(const result of capture.results??[]){
    const snippet=clean(result.snippet);
    if(/(?:Bengaluru|Bangalore)/i.test(snippet)&&/\b(?:road|rd|floor|tower|building|plot|cross|layout|park|workspace|office|[56]\d{5})\b/i.test(snippet))
      candidates.push({address:snippet,kind:'search_result_snippet',source_url:result.url});
  }
  const seen=new Set();const addresses=[];
  for(const c of candidates){
    const address=clean(c.address).replace(/^address\s*:\s*/i,'');
    // Personal contacts and generic neighbourhood-only results are not address leads.
    if(address.length<15||address.length>550||/@|\b(?:phone|mobile|call|email)\s*:/i.test(address)||/\+91[\s-]*\d|\b[6-9]\d{9}\b/.test(address)||!/[0-9]/.test(address))continue;
    if(c.kind==='search_result_snippet'&&!/\b[56]\d{5}\b|(?:\b\d+(?:st|nd|rd|th)?\s*(?:floor|main|cross)\b)|(?:\b(?:no\.?|plot|building)\s*[-#:]?\s*\d)/i.test(address))continue;
    const source_url=publicUrl(c.source_url);if(!source_url)continue;
    const key=address.toLowerCase();if(seen.has(key))continue;seen.add(key);
    addresses.push({...c,address,source_url,verification_status:'unverified',identity_status:c.kind==='google_business_panel'?(capture.panel_identity_status??'not_checked'):'not_checked',panel_name:c.kind==='google_business_panel'?(capture.panel_name??null):null,coordinates:null});
  }
  const links=(capture.results??[]).map(r=>({title:clean(r.title).slice(0,180),url:publicUrl(r.url)})).filter(r=>r.url).slice(0,6);
  return {status:addresses.length?'leads_found':!links.length?'capture_incomplete':'no_address_found',addresses:addresses.slice(0,8),result_links:links,
    reason:addresses.length?'Address claims require company identity, current-address and coordinate verification':'No address extracted; does not mean no office exists'};
}

async function save(path,data){await mkdir(dirname(path),{recursive:true});const tmp=path+'.tmp';await writeFile(tmp,JSON.stringify(data,null,2)+'\n');await rename(tmp,path);}
function stagingPath(path){
  const target=resolve(repositoryRoot,path),work=resolve(repositoryRoot,'work')+'/';
  if(!target.startsWith(work)||!target.endsWith('.json'))throw Error('Output must be a JSON staging file under repository work/');
  return target;
}

/** captureSearch is a rendered-browser adapter. Invocations checkpoint every company. */
export async function runAddressDiscovery({queue,captureSearch,output='work/address-discovery/leads.json',limit=20,delayMs=2500,onProgress=()=>{}}){
  output=stagingPath(output);
  if(!Number.isInteger(limit)||limit<1||limit>500)throw Error('Limit must be 1–500');
  if(delayMs<2000)throw Error('Keep at least two seconds between searches');
  let previous;try{previous=JSON.parse(await readFile(output,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;previous={version:1,records:[]};}
  const records=new Map(previous.records.map(r=>[r.company_slug,r]));
  const done=slug=>records.has(slug)&&!['fetch_failed','capture_incomplete'].includes(records.get(slug).status);
  const todo=queue.filter(c=>!done(c.company_slug)).slice(0,limit);
  for(const c of todo){
    const observed_at=new Date().toISOString();let result;
    try{
      const capture=await captureSearch(c.query,c);
      if(capture.panel_website&&c.website_url){
        const host=u=>new URL(u).hostname.replace(/^www\./,'').toLowerCase();
        if(host(capture.panel_website)!==host(c.website_url)){
          capture.addresses=[];capture.panel_identity_status='website_mismatch';
        }
      }
      result={...c,observed_at,search_url:publicUrl(capture.url),capture_sha256:createHash('sha256').update(JSON.stringify(capture)).digest('hex'),panel_identity:{name:capture.panel_name??null,website:publicUrl(capture.panel_website),status:capture.panel_identity_status??'not_checked'},...extractAddressLeads(capture)};
    }catch(e){result={...c,observed_at,status:'fetch_failed',addresses:[],reason:String(e.message).slice(0,300)};}
    records.set(c.company_slug,result);
    await save(output,{version:1,purpose:'Unverified address discovery; never automatic map acceptance',updated_at:observed_at,queue_size:queue.length,records:[...records.values()]});
    onProgress({company_slug:c.company_slug,status:result.status,addresses:result.addresses.length,completed:records.size,total:queue.length});
    if(['blocked','fetch_failed'].includes(result.status))break;
    if(c!==todo.at(-1))await new Promise(r=>setTimeout(r,delayMs));
  }
  return {output,queue_size:queue.length,processed:records.size,remaining:queue.filter(c=>!done(c.company_slug)).length};
}

/** Use with the connected browser Tab API; read visible results, never hidden application state. */
export async function captureGoogle(tab,query){
  await tab.goto('https://www.google.com/search?'+new URLSearchParams({q:query}).toString());
  // A snapshot observes the new page and waits for the browser's normal rendering.
  await tab.getAXState({emit:false});
  try{await tab.playwright.locator('a h3').first().waitFor({state:'visible',timeoutMs:12000});}catch{}
  try{await tab.playwright.getByRole('link',{name:'Address',exact:true}).first().waitFor({state:'visible',timeoutMs:3500});}catch{}
  return tab.playwright.evaluate(()=>{
    const text=document.body.innerText;
    const addresses=Array.from(document.querySelectorAll('a')).filter(a=>a.innerText.trim()==='Address').map(a=>a.parentElement?.parentElement?.innerText).filter(Boolean);
    const panel=document.querySelector('#rhs');
    const panel_name=Array.from(panel?.querySelectorAll('h2,[role="heading"]')??[]).map(h=>h.innerText).find(t=>t&&t!=='Complementary results')??null;
    const panel_website=Array.from(panel?.querySelectorAll('a[href]')??[]).find(a=>a.innerText.trim()==='Website')?.href??null;
    const results=Array.from(document.querySelectorAll('a h3')).slice(0,6).map(h=>{
      const a=h.closest('a');let p=h.closest('.N54PNb');
      if(!p){p=a;for(let i=0;i<5&&p?.parentElement;i++)p=p.parentElement;}
      return {title:h.innerText,url:a?.href??'',snippet:(p?.innerText??'').slice(0,550)};
    });
    return {url:location.href,text:/unusual traffic|not a robot|before you continue to google/i.test(text)?text.slice(0,1000):'',panel_name,panel_website,panel_identity_status:'unverified_google_match',addresses,results};
  });
}

async function cli(){
  const args=process.argv.slice(2);
  if(args.includes('--help')){console.log('npm run offices:discover -- --packet /absolute/gemini-office-verification\nCreates work/address-discovery/queue.json, excluding accepted/proposed points.\nRun runAddressDiscovery with captureGoogle and a connected browser tab (docs/address-discovery.md). Research staging only; no schedules or automatic acceptance.');return;}
  if(args.length!==2||args[0]!=='--packet')throw Error('Use --packet /absolute/gemini-office-verification or --help');
  const {readdir}=await import('node:fs/promises');const packet=resolve(args[1]);
  const read=async p=>JSON.parse(await readFile(p,'utf8'));
  const inventory=(await read('data/office-review-inventory.json')).companies;
  const accepted=(await read('data/bengaluru-offices.json')).offices;
  const returns=[];
  for(const f of (await readdir(packet+'/returns')).filter(f=>/^G\d+\.json$/.test(f)).sort())returns.push(...(await read(packet+'/returns/'+f)).records);
  const queue=discoveryQueue(inventory,accepted,returns);
  await save(stagingPath('work/address-discovery/queue.json'),{version:1,created_at:new Date().toISOString(),companies:queue});
  console.log(JSON.stringify({queued:queue.length,accepted_excluded:accepted.length,proposed_excluded:returns.filter(r=>r.status==='proposed').length,assignments_modified:false}));
}
if(typeof process!=='undefined'&&process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await cli();
