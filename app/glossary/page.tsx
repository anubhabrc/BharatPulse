import Link from 'next/link';
import SiteHeader from '../components/site-header';
import GlossaryList from '../components/glossary-list';
export default function Glossary(){return <><SiteHeader active="sources"/><main className="reference-page"><section className="intro"><p className="eyebrow">WORDS, WITHOUT THE GUESSWORK</p><h1>The field guide glossary.</h1><p>What our counts, filters and source labels mean.</p><Link href="/sources">Sources & methodology</Link></section><GlossaryList/></main></>;}
