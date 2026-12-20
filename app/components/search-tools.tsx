'use client';
import SearchSelect from './search-select';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
interface SavedSearch {name:string;url:string}
const KEY='bengaluru-listed:saved-searches:v1';
export default function SearchTools({query,mapHref='/?'+query,mapLabel='View on the map'}:{query:string;mapHref?:string;mapLabel?:string}){
 const router=useRouter(),[saved,setSaved]=useState<SavedSearch[]>([]),[saving,setSaving]=useState(false),[name,setName]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{try{const raw:unknown=JSON.parse(localStorage.getItem(KEY)??'[]');if(Array.isArray(raw))setSaved(raw.filter((x):x is SavedSearch=>!!x&&typeof x.name==='string'&&x.name.length<=60&&typeof x.url==='string'&&x.url.startsWith('/directory?')&&!x.url.includes('://')).slice(0,8));}catch{}},[]);
 const persist=(items:SavedSearch[])=>{try{localStorage.setItem(KEY,JSON.stringify(items));setSaved(items);return true;}catch{setMessage('This browser could not save the search. You can still copy its link.');return false;}};
 const url='/directory?'+query;
 return <div className="catalog-query-tools"><button type="button" onClick={()=>setSaving(!saving)}>Save search</button><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(url,location.origin).href);setMessage('Search link copied.');}catch{setMessage('Copy the current browser address to share this search.');}}}>Copy search link</button><a href={mapHref}>{mapLabel}</a><a href={'/api/companies/export?'+query} download>Export results · CSV</a>
 {!!saved.length&&<><label><span className="sr-only">Saved searches on this device</span><SearchSelect><select defaultValue="" onChange={e=>{const match=saved.find(x=>x.url===e.target.value);if(match)router.push(match.url);e.target.value='';}}><option value="">Saved on this device ({saved.length})</option>{saved.map(x=><option key={x.url} value={x.url}>{x.name}</option>)}</select></SearchSelect></label><button type="button" onClick={()=>{if(persist([]))setMessage('Saved searches cleared from this device.');}}>Clear saved</button></>}
 {saving&&<div className="query-save-form"><label><span className="sr-only">Search name</span><input maxLength={60} value={name} placeholder="Name this search…" onChange={e=>setName(e.target.value)}/></label><button type="button" disabled={!name.trim()} onClick={()=>{if(persist([{name:name.trim(),url},...saved.filter(x=>x.url!==url)].slice(0,8))){setSaving(false);setName('');setMessage('Saved on this device. No email alerts are created.');}}}>Save on this device</button></div>}{message&&<span className="query-tool-status" role="status">{message}</span>}</div>;
}
