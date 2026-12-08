'use client';
import {createContext,useContext,useEffect,useState,type ReactNode,type Dispatch,type SetStateAction} from 'react';
import {usePathname} from 'next/navigation';
import SiteHeader from './site-header';
import CompanyExplorer,{type ExplorerProps} from './company-explorer';
const HomeDataContext=createContext<Dispatch<SetStateAction<ExplorerProps>>|null>(null);
// The home workspace lives in the root layout, so internal navigation keeps its
// WebGL canvas, tile cache, camera, style and selection alive. Hidden is inert.
// initialData is only present on a full page load of "/"; elsewhere the workspace mounts when the home page
// delivers its data (client navigation), so other routes never carry the home dataset.
export default function HomeWorkspace({initialData,children}:{initialData:ExplorerProps|null;children:ReactNode}){
  const pathname=usePathname(),[data,setData]=useState<ExplorerProps|null>(initialData),[visited,setVisited]=useState(pathname==='/');
  useEffect(()=>{if(pathname==='/')setVisited(true);},[pathname]);
  const home=pathname==='/';
  return <HomeDataContext.Provider value={setData as Dispatch<SetStateAction<ExplorerProps>>}>{(visited||home)&&<div className="home-workspace" hidden={!home} inert={!home}><div className="app-shell"><link rel="preload" href="/api/basemap/styles/liberty" as="fetch" crossOrigin="anonymous"/><SiteHeader/>{data?<CompanyExplorer {...data} active={home}/>:<div className="workspace-loading" role="status">Loading the map and directory…</div>}</div></div>}{children}</HomeDataContext.Provider>;
}
export function SyncHomeData({data}:{data:ExplorerProps}){
  const update=useContext(HomeDataContext);
  useEffect(()=>{update?.(data);},[data,update]);
  return null;
}
