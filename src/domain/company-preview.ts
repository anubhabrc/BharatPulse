import type {ArchiveCompany} from './notion-archive';
import type {CompanyInfo} from './company-info';
import type {OfficeLocation} from './offices';
import type {NewsItem} from './news';
export interface CompanyPreviewData {company:ArchiveCompany;profile?:CompanyInfo|null;office:OfficeLocation|null;news:NewsItem[];jobs:{stale:boolean;india:number|null;bengaluru:number|null;total:number|null;checked_at:string|null;careers_url:string}|null}
