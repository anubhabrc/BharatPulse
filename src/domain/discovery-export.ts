/** Unknown cells stay blank; spreadsheet formulas are rendered as literal text. */
export function csvCell(value:unknown):string {const raw=value===null||value===undefined?'':String(value),safe=/^[\s\uFEFF]*[=+@\-\t\r]/u.test(raw)?"'"+raw:raw;return '"'+safe.replaceAll('"','""')+'"';}
