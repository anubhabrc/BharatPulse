import type {CompanyRow} from '@/domain/archive-queries';
import {operatingStatusLabels} from '@/domain/company-lifecycle';

export default function CompanyRecordBadges({company}:{company:Pick<CompanyRow,'geo_scope'|'operating_status'|'ownership'>}){
  if(!company.geo_scope&&!company.operating_status)return null;
  return <div className="company-record-badges">
    {company.geo_scope&&<span className="company-record-badge is-periphery">Edge of city</span>}
    {company.operating_status&&<span className="company-record-badge">{company.ownership??operatingStatusLabels[company.operating_status]}</span>}
  </div>;
}
