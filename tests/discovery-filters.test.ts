import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCompanyFacts} from '../src/domain/company-facts';
import {parseFilterRules,matchesRules,factOptions,type FilterGroup} from '../src/domain/discovery-filters';
import {companyFiltersSchema,filterArchiveRows} from '../src/domain/archive-queries';
import {csvCell} from '../src/domain/discovery-export';
const company={slug:'acme',brand_name:'Acme',website_url:null,city:'Bengaluru',sector:'AI Fintech',reported_names:['Acme'],reported_cities:['Bengaluru'],reported_sectors:['AI Fintech'],rounds:[],tracked_amount_usd:null,unpriced_event_count:0,latest_announced_on:null};
const facts=buildCompanyFacts(company,undefined,undefined);
test('nested all/any/exclude groups preserve unknowns and exact decimal USD comparisons',()=>{
 const group:FilterGroup={mode:'all',rules:[{mode:'any',rules:[{field:'sector_groups',op:'any_of',value:['AI & data']},{field:'cities',op:'any_of',value:['Mumbai']}]},{mode:'exclude',rules:[{field:'coverage',op:'any_of',value:['reviewed_directory']}]}]};
 assert.equal(matchesRules(facts,group),true);
 for(const op of ['is_not','gte','lte','between'] as const)assert.equal(matchesRules(facts,{mode:'all',rules:[{field:'funding_usd',op,value:'0',upper:'100'}]}),false);
 assert.equal(matchesRules(facts,{mode:'all',rules:[{field:'funding_usd',op:'unknown'}]}),true);
 const big={...facts,funding_usd:'9007199254740993.0001'};
 assert.equal(matchesRules({...facts,funding_usd:'100.0000'},{mode:'all',rules:[{field:'funding_usd',op:'is',value:'100'}]}),true);
 assert.equal(matchesRules(big,{mode:'all',rules:[{field:'funding_usd',op:'gte',value:'9007199254740993.0002'}]}),false);
 assert.equal(matchesRules(big,{mode:'all',rules:[{field:'funding_usd',op:'between',value:'9007199254740993',upper:'9007199254740993.0001'}]}),true);
 assert.deepEqual(factOptions([facts]).sector_groups,[{value:'AI & data',count:1},{value:'Financial services',count:1}]);
});
test('filter URL schema rejects invalid fields, dates, operators, depth, ranges and limits',()=>{
 const condition={field:'founded_year',op:'gte',value:'2020'};
 for(const rule of [{...condition,field:'password'},{...condition,value:'NaN'},{field:'office_checked',op:'gte',value:'2026-02-31'},{...condition,op:'between',upper:'2019'},{...condition,op:'any_of'}])assert.ok(parseFilterRules(JSON.stringify({mode:'all',rules:[rule]})).error);
 assert.ok(parseFilterRules(JSON.stringify({mode:'all',rules:Array.from({length:13},()=>condition)})).error);
 assert.ok(parseFilterRules(JSON.stringify({mode:'all',rules:[{mode:'any',rules:[{mode:'all',rules:[{mode:'all',rules:[condition]}]}]}]})).error);
 assert.equal(companyFiltersSchema.safeParse({rules:'broken'}).success,false);
 assert.ok(!parseFilterRules(JSON.stringify({mode:'all',rules:[condition]})).error);
});
test('map/directory shared query includes founders and applies office and advanced filters once',()=>{
 const snapshot={schema_version:1 as const,source_name:'test',source_url:'https://example.com',retrieved_at:'2026-12-01T00:00:00Z',coverage:{} as never,companies:[{...company,facts:{...facts,founders:['Ravi Founder']}}]};
 const filters=companyFiltersSchema.parse({q:'ravi',rules:JSON.stringify({mode:'all',rules:[{field:'sector_groups',op:'any_of',value:['AI & data']}]})});
 assert.equal(filterArchiveRows(snapshot,filters).length,1);
 assert.equal(filterArchiveRows(snapshot,{...filters,view:'mapped'}).length,0);
 assert.equal(filterArchiveRows(snapshot,{...filters,view:'mapped'},[{company_slug:'acme',city:'Bengaluru'}]).length,1);
});
test('CSV exports preserve blank unknowns, multiline quotes and prevent spreadsheet formula execution',()=>{
 assert.equal(csvCell(null),'""');assert.equal(csvCell('a,"b"\nc'),'"a,""b""\nc"');assert.equal(csvCell(' =cmd()'),'"\' =cmd()"');assert.equal(csvCell('9007199254740993'),'"9007199254740993"');
});
