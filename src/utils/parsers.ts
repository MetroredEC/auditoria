import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { Historia, Pedido, AuditoriaParam } from '../types';
import { normalizeHeader, normalizeDate, maskId, maskName, simpleHash, parseNumber } from './helpers';

export async function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject)=>{
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result||''));
    fr.onerror = reject;
    fr.readAsText(file);
  });
}

export async function parseARCFromCSV(file: File): Promise<Historia[]> {
  const text = await readTextFile(file);
  const parsed = Papa.parse<any>(text, { header: true, skipEmptyLines: true });
  const headers = parsed.meta.fields?.map(normalizeHeader) || [];
  // Map possible headers
  const idx = (name: string, alts: string[]) => {
    const i = headers.indexOf(name);
    if (i>=0) return i;
    for (const alt of alts){
      const j = headers.indexOf(alt);
      if (j>=0) return j;
    }
    return -1;
  }

  const rows: Historia[] = [];
  for (const r of parsed.data as any[]){
    const obj: any = {};
    for (const k of Object.keys(r)){
      const k2 = normalizeHeader(k);
      obj[k2] = r[k];
    }
    const fecha = normalizeDate(obj['FECHA_ADMISION'] || obj['FECHA ADMISION']);
    const centro = (obj['CENTRO_MEDICO']||'').toString().trim();
    const esp = (obj['ESPECIALIDAD']||'').toString().trim();
    const med = (obj['NOMBRE_MEDICO']||'').toString().trim();
    const adm = (obj['ADMISION']||'').toString().trim();
    const hc = (obj['HISTORIA CLINICA']||obj['HISTORIA_CLINICA']||'').toString().trim();
    const nom = (obj['NOMBRES COMPLETOS']||'').toString().trim();
    if (!adm) continue;
    const pacienteIdHash = simpleHash(hc || nom || adm);
    rows.push({
      admision: adm,
      fecha,
      centro,
      especialidad: esp,
      medico: med,
      pacienteIdHash,
      pacienteMasked: (nom?maskName(nom):maskId(hc)),
      pacienteReal: nom||undefined,
      historia: hc||undefined
    })
  }
  return rows;
}

export function parseAuditoriaParams(csv: string): AuditoriaParam[] {
  const parsed = Papa.parse<any>(csv, { header: true, skipEmptyLines: true });
  const items: AuditoriaParam[] = [];
  for (const r of parsed.data as any[]){
    const id=(r['id']||'').toString().trim();
    if (!id) continue;
    items.push({
      id,
      categoria: (r['categoria']||'General').toString(),
      parametro: (r['parametro']||id).toString(),
      clave_kpi: (r['clave_kpi']||'').toString() as any || undefined,
      descripcion: (r['descripcion']||'').toString()
    });
  }
  return items;
}

export async function parsePedidosFromXLSX(file: File, sheetName='Export'): Promise<Pedido[]> {
  const ab = await file.arrayBuffer();
  const wb = XLSX.read(ab, { type: 'array' });
  const ws = wb.Sheets[sheetName] || wb.Sheets[wb.SheetNames[0]];
  const json = XLSX.utils.sheet_to_json<any>(ws, { defval: '' });
  const rows: Pedido[] = [];
  for (const r of json){
    const obj: any = {};
    for (const k of Object.keys(r)){
      const k2 = normalizeHeader(k);
      obj[k2] = r[k];
    }
    const fecha = normalizeDate(obj['FECHA ADMISION'] || obj['FECHA_ADMISION']);
    const centro = (obj['CENTRO_MEDICO']||'').toString().trim();
    const esp = (obj['ESPECIALIDAD']||'').toString().trim();
    const med = (obj['NOMBRE_MEDICO']||'').toString().trim();
    const adm = (obj['ADMISION']||'').toString().trim();
    const pedidosImg = parseNumber(obj['# PEDIDOS IMG']||obj['NUM PEDIDOS IMG']);
    const pedidosLab = parseNumber(obj['# PEDIDOS LAB']||obj['NUM PEDIDOS LAB']);
    const recetas = parseNumber(obj['# RECETAS']||obj['NUM RECETAS']);
    const diagnosticos = parseNumber(obj['# DIAGNOSTICOS']||obj['NUM DIAGNOSTICOS']);
    if (!adm) continue;
    rows.push({ admision: adm, fecha, centro, especialidad: esp, medico: med, pedidosImg, pedidosLab, recetas, diagnosticos });
  }
  return rows;
}
