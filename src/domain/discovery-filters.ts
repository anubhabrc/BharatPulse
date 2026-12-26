import type {CompanyFacts} from './company-facts';
export type FilterOperator='is'|'is_not'|'contains'|'any_of'|'none_of'|'gte'|'lte'|'between'|'known'|'unknown';
export interface FilterCondition {field:keyof CompanyFacts;op:FilterOperator;value?:string|string[];upper?:string}
export interface FilterGroup {mode:'all'|'any'|'exclude';rules:(FilterCondition|FilterGroup)[]}
export interface FilterField {key:keyof CompanyFacts;label:string;kind:'text'|'choice'|'number'|'money'|'date'|'boolean';category:string;help?:string}
export const FILTER_FIELDS:FilterField[]=[
 {key:'name',label:'Company name',kind:'text',category:'Company'}, {key:'aliases',label:'Reported / alternate name',kind:'text',category:'Company'},
 {key:'description',label:'Product description',kind:'text',category:'Company'},{key:'founders',label:'Founder name',kind:'text',category:'Company'},
 {key:'founded_year',label:'Founding year',kind:'number',category:'Company'}, {key:'category',label:'Company category',kind:'choice',category:'Sector',help:'Fixed categories, sorted from the recorded sector label and description.'},{key:'sector_groups',label:'Sector group',kind:'choice',category:'Sector'},
 {key:'sector',label:'Original sector label',kind:'choice',category:'Sector'},{key:'tags',label:'Sourced company tag',kind:'choice',category:'Sector'},
 {key:'cities',label:'Reported / reviewed presence city',kind:'choice',category:'Location'}, {key:'hq_city',label:'Reviewed global HQ city',kind:'choice',category:'Location'},
 {key:'hq_country',label:'Reviewed global HQ country',kind:'choice',category:'Location'},{key:'areas',label:'Office address neighbourhood',kind:'choice',category:'Location'},
 {key:'has_office',label:'Accepted office point',kind:'boolean',category:'Location'},{key:'office_kind',label:'Office kind',kind:'choice',category:'Location'},
 {key:'office_precision',label:'Office precision',kind:'choice',category:'Location'},{key:'office_checked',label:'Office checked date',kind:'date',category:'Location'},
 {key:'funding_usd',label:'Tracked funding · USD',kind:'money',category:'Funding',help:'Disclosed, included amounts in captured events; not lifetime funding or valuation.'},
 {key:'funding_events',label:'Captured funding events',kind:'number',category:'Funding'}, {key:'stages',label:'Recorded funding stage',kind:'choice',category:'Funding'},
 {key:'transaction_types',label:'Recorded transaction type',kind:'choice',category:'Funding'},{key:'last_funding',label:'Latest captured funding date',kind:'date',category:'Funding'},
 {key:'has_logo',label:'Company logo',kind:'boolean',category:'Evidence'}, {key:'legal_identity',label:'Sourced legal name or registration',kind:'boolean',category:'Evidence'},
 {key:'has_funding',label:'Recorded funding event',kind:'boolean',category:'Funding'},
 {key:'profile_checked',label:'Profile checked date',kind:'date',category:'Evidence'}, {key:'careers',label:'Sourced careers link',kind:'boolean',category:'Jobs & news'},
 {key:'jobs_india',label:'Fresh India job count',kind:'number',category:'Jobs & news'}, {key:'jobs_bengaluru',label:'Fresh Bengaluru job count',kind:'number',category:'Jobs & news'},
 {key:'job_titles',label:'Fresh job title',kind:'text',category:'Jobs & news'}, {key:'job_workplaces',label:'Fresh job workplace',kind:'choice',category:'Jobs & news'},
 {key:'news_count',label:'Linked headline count',kind:'number',category:'Jobs & news'},
];
const fieldLookup=new Map(FILTER_FIELDS.map(f=>[f.key,f]));
export function operatorsFor(kind:FilterField['kind']):FilterOperator[]{return kind==='text'?['contains','is','is_not','known','unknown']:kind==='choice'?['any_of','none_of','contains','known','unknown']:kind==='boolean'?['is']:['gte','lte','between','is','is_not','known','unknown'];}
export const OPERATOR_LABELS:Record<FilterOperator,string>={is:'is',is_not:'is not',contains:'contains',any_of:'is any of',none_of:'is none of',gte:'at least / on or after',lte:'at most / on or before',between:'between',known:'is known',unknown:'is unknown'};
export const emptyGroup=():FilterGroup=>({mode:'all',rules:[]});
const isDate=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const fixed=(v:string)=>{const [whole,part='']=v.split('.');return BigInt(whole)*10000n+BigInt(part.padEnd(4,'0'));};
// Existing saved source selections resolve to the closest factual field.
function migrateCoverage(rule:unknown):FilterCondition|undefined{
 if(!rule||typeof rule!=='object'||!('field' in rule)||rule.field!=='coverage'||!('op' in rule))return;
 if(rule.op==='known'||rule.op==='unknown')return {field:'name',op:rule.op};
 if(!['any_of','none_of','contains'].includes(String(rule.op))||!('value' in rule))return;
 const values=Array.isArray(rule.value)?rule.value:[rule.value];
 if(!values.length||values.length>100||values.some(value=>typeof value!=='string'||!value.trim()||value.length>500))return;
 const matches=(label:string)=>values.some(value=>rule.op==='contains'?label.includes(value.toLowerCase()):label===value.toLowerCase());
 const describes=matches('reviewed_directory'),funding=matches('funding_archive'),exclude=rule.op==='none_of';
 if(describes===funding)return {field:'name',op:describes!==exclude?'known':'unknown'};
 if(describes)return {field:'description',op:exclude?'unknown':'known'};
 return {field:'has_funding',op:'is',value:String(!exclude)};
}
export function parseFilterRules(input:string):{tree:FilterGroup;error?:string}{
 if(!input)return {tree:emptyGroup()};
 try{
  if(input.length>12000)throw Error('Filter groups are too large.');
  const value:unknown=JSON.parse(input);let count=0;
  function group(v:unknown,depth:number):v is FilterGroup{
   if(!v||typeof v!=='object'||depth>3)throw Error('Use no more than three nested filter levels.');
   const g=v as FilterGroup;if(!['all','any','exclude'].includes(g.mode)||!Array.isArray(g.rules)||g.rules.length>12)throw Error('Invalid filter group.');
   for(const [index,original] of g.rules.entries()){
    const rule=g.rules[index]=migrateCoverage(original)??original;
    if(++count>36)throw Error('Use no more than 36 conditions and groups.');
    if(rule&&typeof rule==='object'&&'mode' in rule){group(rule,depth+1);continue;}
    const c=rule as FilterCondition,field=fieldLookup.get(c?.field);if(!field||!operatorsFor(field.kind).includes(c.op))throw Error('Unknown filter field or operator.');
    if(c.op==='known'||c.op==='unknown')continue;
    const values=Array.isArray(c.value)?c.value:[c.value];if(!values.length||values.length>100||values.some(v=>typeof v!=='string'||!v.trim()||v.length>500))throw Error('Choose a value for every condition.');
    if(!['any_of','none_of'].includes(c.op)&&Array.isArray(c.value))throw Error('This condition needs one value.');
    const validate=(v:string)=>field.kind==='boolean'?['true','false'].includes(v):field.kind==='date'?isDate(v):field.kind==='number'?/^\d{1,9}$/.test(v):field.kind==='money'?/^\d{1,24}(?:\.\d{1,4})?$/.test(v):true;
    if(!values.every(v=>validate(v!)))throw Error('A number, date or yes/no value is invalid.');
    if(c.op==='between'&&(typeof c.upper!=='string'||!validate(c.upper)||(field.kind==='date'?String(c.value)>c.upper:fixed(String(c.value))>fixed(c.upper))))throw Error('Range start must be before its end.');
   }return true;
  }
  group(value,1);return {tree:value as FilterGroup};
 }catch(error){return {tree:emptyGroup(),error:error instanceof Error?error.message:'Invalid filter groups.'};}
}
export function matchesRules(facts:CompanyFacts,group:FilterGroup):boolean{
 if(!group.rules.length)return true;
 const match=(rule:FilterCondition|FilterGroup):boolean=>{
  if('mode' in rule)return matchesRules(facts,rule);
  const actual=facts[rule.field],unknown=actual===null||actual===undefined||actual===''||Array.isArray(actual)&&!actual.length;
  if(rule.op==='unknown')return unknown;if(rule.op==='known')return !unknown;if(unknown)return false;
  const values=(Array.isArray(actual)?actual:[actual]).map(v=>String(v).toLocaleLowerCase('en'));
  const wanted=(Array.isArray(rule.value)?rule.value:[rule.value??'']).map(v=>v.toLocaleLowerCase('en'));
  const kind=fieldLookup.get(rule.field)!.kind;
  const equal=(kind==='money'||kind==='number')?fixed(String(actual))===fixed(String(rule.value)):values.some(v=>wanted.includes(v));
  if(['is','any_of'].includes(rule.op))return equal;if(['is_not','none_of'].includes(rule.op))return !equal;
  if(rule.op==='contains')return values.some(v=>v.includes(wanted[0]));
  const field=fieldLookup.get(rule.field)!,v=String(actual),lower=String(rule.value),upper=rule.upper??lower;
  const cmp=(a:string,b:string)=>field.kind==='date'?a.localeCompare(b):fixed(a)>fixed(b)?1:fixed(a)<fixed(b)?-1:0;
  return rule.op==='gte'?cmp(v,lower)>=0:rule.op==='lte'?cmp(v,lower)<=0:cmp(v,lower)>=0&&cmp(v,upper)<=0;
 };
 return group.mode==='any'?group.rules.some(match):group.mode==='exclude'?!group.rules.every(match):group.rules.every(match);
}
export function factOptions(facts:CompanyFacts[]):Record<string,{value:string;count:number}[]>{
 return Object.fromEntries(FILTER_FIELDS.filter(f=>f.kind==='choice').map(f=>{const counts=new Map<string,number>();for(const fact of facts){const raw=fact[f.key];for(const value of new Set((Array.isArray(raw)?raw:[raw]).filter((v):v is string=>typeof v==='string'&&!!v)))counts.set(value,(counts.get(value)??0)+1);}return [f.key,[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([value,count])=>({value,count}))];}));
}
