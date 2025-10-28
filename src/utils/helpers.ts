import dayjs from 'dayjs';

export function normalizeHeader(h: string): string {
  return h.replace(/^\ufeff/, '').replace(/[\t\r\n]/g,' ').replace(/\s+/g,' ').trim().toUpperCase();
}

export function normalizeDate(input: any): string {
  if (!input) return '';
  if (input instanceof Date) return input.toISOString();
  const s = String(input).trim();
  if (!s) return '';
  // dd/mm/yyyy or d/m/yyyy
  const m1 = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/);
  if (m1) {
    const d = parseInt(m1[1],10), mo = parseInt(m1[2],10)-1, y = parseInt(m1[3].length===2?('20'+m1[3]):m1[3],10);
    return new Date(Date.UTC(y,mo,d)).toISOString();
  }
  // yyyy-mm-dd
  const m2 = s.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
  if (m2) {
    const y = parseInt(m2[1],10), mo = parseInt(m2[2],10)-1, d = parseInt(m2[3],10);
    return new Date(Date.UTC(y,mo,d)).toISOString();
  }
  // dayjs fallback
  const d = dayjs(s);
  return d.isValid() ? d.toDate().toISOString() : '';
}

export function maskName(full: string): string {
  const parts = (full||'').trim().split(/\s+/);
  const mask = (s: string) => s ? (s[0] + '***') : '';
  return parts.slice(0,2).map(mask).join(' ');
}

export function maskId(hc: string): string {
  if (!hc) return '';
  const end = hc.slice(-4);
  return '***' + end;
}

export function simpleHash(str: string): string {
  let h = 2166136261 >>> 0;
  for (let i=0;i<str.length;i++){
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ('00000000'+(h>>>0).toString(16)).slice(-8);
}

export function parseNumber(x:any): number{
  if (x===null || x===undefined) return 0;
  const n = Number(String(x).replace(/[^0-9.-]/g,''));
  return isFinite(n) ? n : 0;
}

export function withinDays(aIso: string, bIso: string, days: number): boolean {
  const a = dayjs(aIso), b = dayjs(bIso);
  return Math.abs(a.diff(b, 'day')) <= days;
}

export function formatPct(v: number): string{
  return (v*100).toFixed(1)+'%';
}
