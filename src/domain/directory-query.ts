import type {CompanyRow} from './archive-queries';

/** Clamp saved page offsets after records or filters change. */
export function directoryResults(rows:CompanyRow[],offset:number,limit:number){
  const pageOffset=rows.length?Math.min(offset,Math.floor((rows.length-1)/limit)*limit):0;
  return {companies:rows.slice(pageOffset,pageOffset+limit),total:rows.length,offset:pageOffset};
}
