import Link from 'next/link';
import SiteHeader from '../components/site-header';
export default function Page(){return <><SiteHeader active="directory"/><main><section className="page-intro"><p className="eyebrow">BENGALURU LISTED</p><h1>Directory</h1><p>A dedicated company directory is coming. For now, search Bengaluru company records and open filters on Explore.</p><Link className="button-link" href="/">Explore companies</Link></section></main></>;}
