'use client';
import {useState} from 'react';
import assets from '../../data/company-logos.json';
import {companyColor,companyInitials} from '@/domain/presentation';

/** Decorative mark; the adjacent company name supplies its accessible label. */
export default function CompanyMark({slug,name,className=''}:{slug:string;name:string;className?:string}){
  const logo=assets.logos.find(asset=>asset.company_slug===slug);
  const [failed,setFailed]=useState('');
  const available=logo&&failed!==logo.src;
  return <span className={`company-monogram company-mark ${className}`} style={{background:available?(logo.surface==='dark'?'#18212f':'#fff'):companyColor(name)}} aria-hidden="true">
    {available?<img src={logo.src} alt="" width={logo.width} height={logo.height} loading="lazy" decoding="async" onError={()=>setFailed(logo.src)}/>:companyInitials(name)}
  </span>;
}
