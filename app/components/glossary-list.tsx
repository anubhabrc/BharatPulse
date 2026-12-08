'use client';
import SearchSelect from './search-select';
import {useState} from 'react';
import {glossary} from '@/domain/glossary';
export default function GlossaryList(){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('');
 const terms=glossary.filter(t=>(!category||t.category===category)&&`${t.term} ${t.definition}`.toLowerCase().includes(query.trim().toLowerCase()));
 return <><div className="glossary-tools"><label>Find a term<input type="search" placeholder="Funding, offices, filters…" value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Topic<SearchSelect><select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All topics</option>{[...new Set(glossary.map(t=>t.category))].map(c=><option key={c}>{c}</option>)}</select></SearchSelect></label></div><p className="muted" role="status">{terms.length} terms</p><div className="glossary-grid">{terms.map(t=><section key={t.id} id={t.id} className="glossary-term"><span className="eyebrow">{t.category}</span><h2><a href={`#${t.id}`}>{t.term}</a></h2><p>{t.definition}</p></section>)}</div>{!terms.length&&<p>No matching term. Try another word or topic.</p>}</>;
}
