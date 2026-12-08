import {SITE_DESCRIPTION,SITE_NAME,SITE_TITLE} from '@/domain/site';
import type {Metadata,Viewport} from 'next';
import {headers} from 'next/headers';
import './globals.css';
import HomeWorkspace from './components/home-workspace';
import {homeData,homeDataKey} from '@/lib/home';
import SoundFeedback from './components/sound-feedback';
export const metadata:Metadata={title:{default:SITE_TITLE,template:`%s · ${SITE_NAME}`},description:SITE_DESCRIPTION,applicationName:SITE_NAME};
export const viewport:Viewport={themeColor:'#f7f5f0'};
export default async function Layout({children}:{children:React.ReactNode}) {
  // Only a full document request for "/" embeds the workspace data (the proxy marks it). Client navigations to "/"
  // (RSC requests) receive the data from the home page through SyncHomeData instead, so nothing is sent twice.
  const h=await headers();
  const initialData=h.get('x-lb-home')==='document'?await homeData(homeDataKey(new URLSearchParams(h.get('x-lb-search')??''))):null;
  return <html lang="en"><head><link rel="preload" href="/fonts/space-grotesk-latin-v1.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/></head><body><SoundFeedback><HomeWorkspace initialData={initialData}>{children}</HomeWorkspace></SoundFeedback></body></html>;
}
