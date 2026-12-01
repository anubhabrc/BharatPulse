import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOfficeResearchReturn} from '../src/domain/office-research';
import data from '../data/bengaluru-offices.json';
const {review_status:_accepted,...office}=data.offices[0];
const candidate={...office,id:'candidate-review',company_slug:'assigned-company'};
const record={company_slug:candidate.company_slug,status:'proposed',office:candidate,evidence:[{kind:'address',url:candidate.address_source_url,note:'Company publishes the office address.'},{kind:'coordinate',url:candidate.coordinate_source_url,note:'Named commercial campus independently matches.'}],reason:'Candidate ready for source review, not automatically accepted.'};
const input={version:1,batch_id:'G01',checked_on:'2026-12-01',records:[record]};
const assignment={batch_id:'G01',slugs:[candidate.company_slug]};
const parse=(value:unknown,accepted:string[]=[])=>parseOfficeResearchReturn(value,assignment,accepted,'2026-12-01');
test('external office research is scoped, complete, dated and read-only; proposals never carry accepted labels',()=>{
  assert.equal(parse(input).records[0].status,'proposed');
  for(const value of [{...input,batch_id:'G02'},{...input,checked_on:'2026-12-02'},{...input,records:[record,record]}, {...input,records:[]}, {...input,records:[{...record,company_slug:'other-company'}]}, {...input,records:[{...record,office:{...candidate,review_status:'accepted'}}]}])assert.throws(()=>parse(value));
  assert.throws(()=>parse(input,[candidate.company_slug]));
  assert.throws(()=>parseOfficeResearchReturn(input,{...assignment,slugs:[...assignment.slugs,'missing']},[],'2026-12-01'));
});
test('research proposals require precise provenance; rejected/coarse/foreign points cannot pass as accepted offices',()=>{
  for(const patch of [{precision:'locality'},{latitude:19},{coordinate_source_url:'https://www.openstreetmap.org/'},{company_slug:'another-company'},{checked_on:'2026-12-02'},{private_contact:'not allowed'}])assert.throws(()=>parse({...input,records:[{...record,office:{...candidate,...patch}}]}));
  assert.throws(()=>parse({...input,records:[{...record,evidence:record.evidence.slice(0,1)}]}));
  const held={...record,status:'needs_review',office:null,evidence:[],reason:'No independently matched building or company-published map destination found.'};
  assert.equal(parse({...input,records:[held]}).records[0].office,null);
  assert.throws(()=>parse({...input,records:[{...held,office:candidate}]}));
});

test('optional profile enrichment is company-matched, source-backed and dated independently of office acceptance',()=>{
  const profile={slug:candidate.company_slug,description:{text:'Builds software for business users.',source_url:'https://example.com/product'},founders:[],founded_year:null,checked_on:'2026-12-01'};
  const withProfile={...record,profile,evidence:[...record.evidence,{kind:'product',url:profile.description.source_url,note:'Primary product page describes this company software.'}]};
  assert.equal(parse({...input,records:[withProfile]}).records[0].profile?.slug,candidate.company_slug);
  for(const patch of [{slug:'unrelated-company'},{checked_on:'2026-12-02'},{description:{...profile.description,source_url:'https://unrelated.example/product'}}])assert.throws(()=>parse({...input,records:[{...withProfile,profile:{...profile,...patch}}]}));
});
