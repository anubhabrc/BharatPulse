'use client';
import {useState} from 'react';
import index from '../../data/company-logo-index.json';
import {companyColor,companyInitials} from '@/domain/presentation';

const logos=new Map(Object.entries(index));

/** Decorative mark; the adjacent company name supplies its accessible label. */
export default function CompanyMark({slug,name,className=''}:{slug:string;name:string;className?:string}){
  const [fingerprint,surface,batch]=logos.get(slug)??[];
  const src=fingerprint?`/company-logos/${batch?batch+'/':''}${slug}-${fingerprint}.png`:'';
  const [failed,setFailed]=useState('');
  const available=src&&failed!==src;
  return <span className={`company-monogram company-mark ${className}`} style={{background:available?(surface==='dark'?'#18212f':'#fff'):companyColor(name)}} aria-hidden="true">
    {available?<img src={src} alt="" width={256} height={256} loading="lazy" decoding="async" onError={()=>setFailed(src)}/>:companyInitials(name)}
  </span>;
}
