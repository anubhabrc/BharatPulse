import Link from 'next/link';
import {PulseMark} from './icons';
export default function SiteHeader({active='explore'}:{active?:'explore'|'directory'|'vcs'|'jobs'|'news'|'sources'|'company'}){
  const links=[['explore','/','Explore'],['directory','/directory','Directory'],['vcs','/vcs','VCs'],['jobs','/jobs','Jobs'],['news','/news','Newsroom'],['sources','/sources','Sources']];
  return <header className="site-header"><Link href="/" className="brand" aria-label="Bengaluru listed home"><span className="brand-mark"><PulseMark/></span><span>Bengaluru<span className="brand-geo">listed</span></span></Link><nav aria-label="Main navigation">{links.map(([id,href,label])=><Link key={id} href={href} aria-current={(active===id||id==='explore'&&active==='company')?'page':undefined}>{label}</Link>)}</nav><div className="header-note">BENGALURU’S STARTUP LANDSCAPE</div></header>;
}
