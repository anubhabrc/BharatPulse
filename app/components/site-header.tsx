import Link from 'next/link';
import {PulseMark} from './icons';
import {SoundToggle} from './sound-feedback';
import {SITE_NAME} from '@/domain/site';
export default function SiteHeader({active='explore'}:{active?:'explore'|'directory'|'vcs'|'jobs'|'news'|'sources'|'company'}){
  const links=[['explore','/','Map'],['directory','/directory','Directory'],['vcs','/vcs','Investors'],['jobs','/jobs','Jobs'],['news','/news','Newsroom'],['sources','/sources','Sources']];
  return <header className="site-header"><Link href="/" className="brand" aria-label={`${SITE_NAME} home`}><span className="brand-mark"><PulseMark/></span><span>{SITE_NAME}</span></Link><nav aria-label="Main navigation">{links.map(([id,href,label])=><Link key={id} href={href} aria-current={(active===id||id==='explore'&&active==='company')?'page':undefined}>{label}</Link>)}</nav><SoundToggle/><div className="header-note">INDIA’S STARTUP DIRECTORY · BENGALURU FIRST</div></header>;
}
