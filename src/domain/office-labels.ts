export const officeKindLabel={registered_office:'Registered office',corporate_office:'Corporate office',business_office:'Business office',business_contact:'Business contact',public_facility:'Public business facility'} as const;

import type {OfficeLocation} from './offices';
export const officePrecisionLabel={building:'Building',campus:'Campus',locality:'Approximate locality'} as const;
export const officeCoordinateSource={osm_feature:'OpenStreetMap location',company_published_map_link:'Company-published location',google_maps_marker:'Google Maps location'} as const;
export const officeCoordinateCredit={osm_feature:'Coordinates: © OpenStreetMap contributors · ODbL',company_published_map_link:'Coordinates: company-published map destination',google_maps_marker:'Coordinates: Google Maps marker for this office'} as const;
export function officeAccuracyLabel(office:Pick<OfficeLocation,'coordinate_method'|'precision'>){
  if(office.precision==='locality')return 'This pin marks the reported locality. The office building and entrance are unresolved.';
  if(office.coordinate_method==='company_published_map_link')return 'Destination point published by the company. The visitor entrance has not been confirmed.';
  if(office.coordinate_method==='google_maps_marker')return 'Google Maps marker for this office. The floor and visitor entrance have not been confirmed.';
  return office.precision==='campus'?'Campus-level location. The exact tower, floor and visitor entrance are not resolved.':'Building-level location. The floor and visitor entrance have not been confirmed.';
}
