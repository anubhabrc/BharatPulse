import type {CompanyRow} from './archive-queries';
export type DirectoryView='all'|'mapped'|'reviewed';
/** Search enriched facts before pagination. Funding/source semantics belong to the shared query. */
export function directoryResults(rows:CompanyRow[],query:string,view:DirectoryView,mapped:ReadonlySet<string>,offset:number,limit:number,aliases:ReadonlyMap<string,string>=new Map()){
  const terms=query.trim().toLocaleLowerCase('en').split(/\s+/).filter(Boolean);
  const matches=rows.filter(row=>{
    if(view==='mapped'&&!mapped.has(row.slug)||view==='reviewed'&&row.coverage!=='reviewed_directory')return false;
    const text=[row.brand_name,row.slug.replaceAll('-',' '),aliases.get(row.slug),row.description,...row.founders??[],...row.tags??[]].filter(Boolean).join(' ').toLocaleLowerCase('en');
    return terms.every(term=>text.includes(term));
  });
  const pageOffset=matches.length?Math.min(offset,Math.floor((matches.length-1)/limit)*limit):0;
  return {companies:matches.slice(pageOffset,pageOffset+limit),total:matches.length,offset:pageOffset};
}
