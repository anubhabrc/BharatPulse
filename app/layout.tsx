import {SITE_TITLE} from '@/domain/site';
import type {Metadata} from 'next';
import './globals.css';
import HomeWorkspace from './components/home-workspace';
import {homeData} from '@/lib/home';
import SoundFeedback from './components/sound-feedback';
export const metadata:Metadata={title:SITE_TITLE,description:'Explore Bengaluru companies, sourced office locations, founders, jobs and news.'};
export default async function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head><link rel="preload" href="/fonts/space-grotesk-latin-v1.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/></head><body><SoundFeedback><HomeWorkspace initialData={await homeData('{}')}>{children}</HomeWorkspace></SoundFeedback></body></html>;
}
