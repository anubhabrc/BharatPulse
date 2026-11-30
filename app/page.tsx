import {homeData} from '@/lib/home';
import {SyncHomeData} from './components/home-workspace';
export const dynamic='force-dynamic';
export default async function Home({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
  return <SyncHomeData data={await homeData(JSON.stringify(await searchParams))}/>;
}
