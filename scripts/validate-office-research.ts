import {readFile} from 'node:fs/promises';
import {parseOfficeResearchReturn} from '../src/domain/office-research';
const args=process.argv.slice(2);
if(args.length!==6||args[0]!=='--assignment'||args[2]!=='--result'||args[4]!=='--as-of')throw new Error('Usage: npm run offices:review -- --assignment batch.json --result returned.json --as-of YYYY-MM-DD (read-only)');
if(!/^\d{4}-\d{2}-\d{2}$/.test(args[5]))throw new Error('An explicit review date is required');
const assignment=JSON.parse(await readFile(args[1],'utf8'));
const offices=JSON.parse(await readFile('data/bengaluru-offices.json','utf8'));
const batch=parseOfficeResearchReturn(JSON.parse(await readFile(args[3],'utf8')),assignment,offices.offices.map((o:{company_slug:string})=>o.company_slug),args[5]);
console.log(JSON.stringify({batch:batch.batch_id,records:batch.records.length,proposed:batch.records.filter(r=>r.status==='proposed').length,held:batch.records.filter(r=>r.status!=='proposed').length,accepted_data_modified:false,note:'Shape/scope checks passed. Independently review sources before publishing.'},null,2));
