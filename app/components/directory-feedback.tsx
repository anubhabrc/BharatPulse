const issueForm='https://github.com/anubhabrc/BharatPulse/issues/new';

export default function DirectoryFeedback({company}:{company?:{slug:string;brand_name:string}}){
  const label=company?'Suggest a correction':'Request a company';
  const title=company?`Directory correction for ${company.brand_name}`:'Company request';
  const details=company?`Profile: https://bharatpulse-kappa.vercel.app/company/${company.slug}\n\nCorrection:\n\nPublic evidence link:\n`:'Company name:\nWebsite:\nCity or office location:\nPublic evidence link:\n';
  const body=details+'\nPlease use public sources and omit personal details.';
  const query=new URLSearchParams({title,body});
  return <a href={`${issueForm}?${query}`} target="_blank" rel="noreferrer" title="Opens a public GitHub issue draft">{label}</a>;
}
