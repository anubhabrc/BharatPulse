import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,renameSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

// Reviewed logo batches: each public folder is unpacked from its committed bundle(s) before Next serves /public.
const BUNDLES={
  '2026-12-10':['data/bengaluru-logos-2026-12-10-1.tar.gz','data/bengaluru-logos-2026-12-10-2.tar.gz'],
  '2026-12-11-ncr-mmr':['data/ncr-mmr-logos-2026-12-11.tar.gz'],
  '2026-12-11-discovery':['data/discovery-logos-2026-12-11.tar.gz'],
  '2026-12-13-wave3':['data/wave3-logos-2026-12-13.tar.gz'],
  '2026-12-15-hg2':['data/hg2-logos-2026-12-15.tar.gz'],
  '2026-12-19-he1':['data/he1-logos-2026-12-19.tar.gz'],
  '2026-12-20-hk1':['data/hk1-logos-2026-12-20.tar.gz'],
  '2026-12-20-fix':['data/fix-logos-2026-12-20.tar.gz'],
  '2026-12-20-r2':['data/r2-logos-2026-12-20.tar.gz'],
  '2026-12-21-hl2':['data/hl2-logos-2026-12-21.tar.gz'],
  '2026-12-22-hl3':['data/hl3-logos-2026-12-22.tar.gz'],
  '2026-12-22-hs1':['data/hs1-logos-2026-12-22.tar.gz'],
  '2026-12-23-hs1b':['data/hs1b-logos-2026-12-23.tar.gz'],
  '2026-12-26-hs1c':['data/hs1c-logos-2026-12-26.tar.gz'],
  '2026-12-26-hm7':['data/hm7-logos-2026-12-26.tar.gz'],
  '2026-12-27-w1a':['data/w1a-logos-2026-12-27.tar.gz'],
  '2026-12-27-w1b':['data/w1b-logos-2026-12-27.tar.gz'],
  '2026-12-27-w1c':['data/w1c-logos-2026-12-27.tar.gz'],
  '2026-12-27-w1d':['data/w1d-logos-2026-12-27.tar.gz'],
  '2026-12-27-w1e':['data/w1e-logos-2026-12-27.tar.gz'],
  '2026-12-27-w1f':['data/w1f-logos-2026-12-27.tar.gz'],
  '2026-12-28-w1g':['data/w1g-logos-2026-12-28.tar.gz'],
  '2026-12-29-w1h':['data/w1h-logos-2026-12-29.tar.gz'],
  '2026-12-30-w1i':['data/w1i-logos-2026-12-30.tar.gz'],
};

export function prepareCompanyLogos(){
  const manifest=JSON.parse(readFileSync('data/company-logos.json','utf8'));
  for(const [batch,bundles] of Object.entries(BUNDLES)){
    const output=`public/company-logos/${batch}`;
    const files=manifest.logos
      .filter(logo=>logo.src.startsWith(`/company-logos/${batch}/`))
      .map(logo=>logo.src.split('/').at(-1));
    if(!files.length||files.every(filename=>existsSync(join(output,filename))))continue;
    const staged=mkdtempSync('data/.unpack-company-logos-');
    try{
      for(const bundle of bundles)execFileSync('tar',['-xzf',bundle,'-C',staged]);
      mkdirSync(output,{recursive:true});
      for(const filename of files)renameSync(join(staged,filename),join(output,filename));
    }finally{
      rmSync(staged,{recursive:true,force:true});
    }
  }
}
