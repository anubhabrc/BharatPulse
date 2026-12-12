import {METROS,type Metro} from '@/domain/metros';

/** Discreet "i" beside the Location filter: what choosing a metro includes. Generated from the metro registry so it never drifts. */
export default function MetroScopeInfo(){
  const metros=(METROS as readonly Metro[]).filter(metro=>metro.members.length>1);
  return <details className="field-info">
    <summary aria-label="What metro locations include"><span aria-hidden="true">i</span></summary>
    <div className="field-info-panel" role="note">
      {metros.map(metro=><p key={metro.id}><strong>{metro.name}</strong> includes {metro.members.filter(m=>m!==metro.name&&!/-|NCR/.test(m)).join(', ')}{metro.edge.length?`, and edge-of-city ${metro.edge.join(', ')}`:''}.</p>)}
      <p>A single city, such as plain “Delhi”, means that city only.</p>
    </div>
  </details>;
}
