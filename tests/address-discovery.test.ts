import {test} from 'node:test';
import assert from 'node:assert/strict';
import {discoveryQueue,extractAddressLeads,runAddressDiscovery} from '../scripts/address-discovery.mjs';
test('discovery excludes accepted and proposed offices without dropping held companies',()=>{
  const rows=['accepted','proposed','held','fresh'].map(company_slug=>({company_slug,brand_name:company_slug,website_url:null}));
  assert.deepEqual(discoveryQueue(rows,[{company_slug:'accepted'}],[{company_slug:'proposed',status:'proposed'},{company_slug:'held',status:'needs_review'}]).map((c:{company_slug:string})=>c.company_slug),['held','fresh']);
});
test('address claims remain unverified and omit personal contact-shaped strings',()=>{
  const r=extractAddressLeads({url:'https://www.google.com/search?q=company',addresses:['Address: 2nd Floor, CPR Origin Building, HSR Layout, Bengaluru 560102','Email: private@example.com, 12 Main Road'],results:[]});
  assert.equal(r.addresses.length,1);assert.equal(r.addresses[0].verification_status,'unverified');assert.equal(r.addresses[0].coordinates,null);
  assert.equal(extractAddressLeads({text:'Our systems detected unusual traffic'}).status,'blocked');
  assert.equal(extractAddressLeads({addresses:[],results:[]}).status,'capture_incomplete');
  assert.equal(extractAddressLeads({url:'https://www.google.com/search?q=company',results:[{title:'A business',url:'https://example.com',snippet:'Company in HSR Layout, Bangalore. Reviews 5.0 (12)'}]}).addresses.length,0);
});
test('discovery cannot write into accepted data or supplier directories',async()=>{
  await assert.rejects(runAddressDiscovery({queue:[],captureSearch:()=>{},output:'data/bengaluru-offices.json'}),/staging file/);
  await assert.rejects(runAddressDiscovery({queue:[],captureSearch:()=>{},output:'work/../data/test.json'}),/staging file/);
});
