import {headers} from 'next/headers';
import {homeData,homeDataKey} from '@/lib/home';
import {SyncHomeData} from './components/home-workspace';
export const dynamic='force-dynamic';
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const h=await headers();
  // Document request: the root layout already embedded this exact dataset.
  if(h.get('x-lb-home')==='document')return null;
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries(await searchParams))for(const v of [value].flat())if(v!==undefined)params.append(key,v);
  return <SyncHomeData data={await homeData(homeDataKey(params))}/>;
}
