/** Existing gazetteer aliases and obvious spelling variants, never inferred office geography. */
const ALIASES:Record<string,string>={bangalore:'Bengaluru',bengaluru:'Bengaluru',gurgaon:'Gurugram',gurugram:'Gurugram',hyerabad:'Hyderabad',hyderabad:'Hyderabad',bhubaneshwar:'Bhubaneswar',bhubaneswar:'Bhubaneswar',belgaum:'Belagavi',belagavi:'Belagavi',mangalore:'Mangaluru',mangaluru:'Mangaluru',mysore:'Mysuru',mysuru:'Mysuru',nasik:'Nashik',nashik:'Nashik',tiruppur:'Tiruppur','delhi ncr':'Delhi-NCR','delhi - ncr':'Delhi-NCR','delhi-ncr':'Delhi-NCR','new delhi':'Delhi'};
export function cityLabel(value:string|null|undefined):string|null{
 if(!value?.trim())return null;const text=value.normalize('NFKC').trim().replace(/\s+/g,' ');
 if(/^(?:not stated|n\/?a|unknown|undisclosed)(?:$|\s*\()/i.test(text))return null;
 return ALIASES[text.toLocaleLowerCase('en')]??text;
}
