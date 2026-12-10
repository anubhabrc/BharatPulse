import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,renameSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

export function prepareCompanyLogos(){
  const manifest=JSON.parse(readFileSync('data/company-logos.json','utf8'));
  const output='public/company-logos/2026-12-10';
  const files=manifest.logos
    .filter(logo=>logo.src.startsWith('/company-logos/2026-12-10/'))
    .map(logo=>logo.src.split('/').at(-1));
  if(files.every(filename=>existsSync(join(output,filename))))return;

  // Extract the bundled, reviewed PNGs before Next serves the public directory.
  const staged=mkdtempSync('data/.unpack-company-logos-');
  try{
    for(const batch of [1,2]){
      execFileSync('tar',['-xzf',`data/bengaluru-logos-2026-12-10-${batch}.tar.gz`,'-C',staged]);
    }
    mkdirSync(output,{recursive:true});
    for(const filename of files)renameSync(join(staged,filename),join(output,filename));
  }finally{
    rmSync(staged,{recursive:true,force:true});
  }
}
