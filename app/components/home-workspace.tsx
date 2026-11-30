'use client';
import {createContext,useContext,useEffect,useState,type ReactNode,type Dispatch,type SetStateAction} from 'react';
import {usePathname} from 'next/navigation';
import SiteHeader from './site-header';
import CompanyExplorer,{type ExplorerProps} from './company-explorer';
const HomeDataContext=createContext<Dispatch<SetStateAction<ExplorerProps>>|null>(null);
// The home workspace lives in the root layout, so internal navigation keeps its
// WebGL canvas, tile cache, camera, style and selection alive. Hidden is inert.
export default function HomeWorkspace({initialData,children}:{initialData:ExplorerProps;children:ReactNode}){
  const pathname=usePathname(),[data,setData]=useState(initialData),[visited,setVisited]=useState(pathname==='/');
  useEffect(()=>{if(pathname==='/')setVisited(true);},[pathname]);
  return <HomeDataContext.Provider value={setData}>{(visited||pathname==='/')&&<div className="home-workspace" hidden={pathname!=='/'} inert={pathname!=='/'}><div className="app-shell"><link rel="preload" href="/api/basemap/styles/liberty" as="fetch" crossOrigin="anonymous"/><SiteHeader/><CompanyExplorer {...data} active={pathname==='/'}/></div></div>}{children}</HomeDataContext.Provider>;
}
export function SyncHomeData({data}:{data:ExplorerProps}){
  const update=useContext(HomeDataContext);
  useEffect(()=>{update?.(data);},[data,update]);
  return null;
}
