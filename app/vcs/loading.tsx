import SiteHeader from '../components/site-header';

export default function Loading(){
  return <div className="app-shell">
    <SiteHeader active="vcs"/>
    <div className="workspace-loading" role="status">Loading investors…</div>
  </div>;
}
