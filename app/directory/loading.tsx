import SiteHeader from '../components/site-header';

export default function Loading(){
  return <div className="app-shell">
    <SiteHeader active="directory"/>
    <div className="workspace-loading" role="status">Loading company directory…</div>
  </div>;
}
