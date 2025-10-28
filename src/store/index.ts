import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Historia, Pedido, Auditoria, Asignacion, Hallazgo, AuditoriaParam, Usuario } from '../types';
import { idbGet, idbSet } from '../utils/idb';
import dayjs from 'dayjs';

type Filters = {
  mesISO: string; // YYYY-MM
  ciudad?: string;
  centro?: string;
  especialidad?: string;
  medico?: string;
  auditor?: string;
  estado?: string;
  showPII: boolean;
}

type DataState = {
  historias: Historia[];
  pedidos: Pedido[];
  usuarios: Usuario[];
  params: AuditoriaParam[];
  centrosMap: Record<string,string>;
  estratificacion?: any;
}

type AppState = {
  filters: Filters;
  data: DataState;
  asignaciones: Asignacion[];
  auditorias: Auditoria[];
  hallazgos: Hallazgo[];
  session?: { user: Usuario } | null;
  toast?: string | null;
  setToast: (msg: string|null)=>void;
  loadDefaults: ()=>Promise<void>;
  setUsuarios: (u:Usuario[])=>void;
  setParams: (p:AuditoriaParam[])=>void;
  setCentros: (m:Record<string,string>)=>void;
  setEstratificacion: (e:any)=>void;
  setHistorias: (h:Historia[])=>void;
  setPedidos: (p:Pedido[])=>void;
  login: (email:string, password:string)=>boolean;
  logout: ()=>void;
  setFilter: (k:keyof Filters, v:any)=>void;
  autoAsignar: ()=>void;
  setAsignaciones: (a:Asignacion[])=>void;
  upsertAuditoria: (a:Auditoria)=>void;
  upsertHallazgo: (h:Hallazgo)=>void;
  exportState: ()=>string;
  importState: (jsonStr:string)=>void;
}

export const useAppStore = create<AppState>()(persist((set, get)=>({
  filters: { mesISO: dayjs().format('YYYY-MM'), showPII: false },
  data: { historias: [], pedidos: [], usuarios: [], params: [], centrosMap: {} },
  asignaciones: [],
  auditorias: [],
  hallazgos: [],
  session: null,
  toast: null,
  setToast: (msg)=> set({toast: msg}),
  loadDefaults: async()=>{
    // Users
    const users = await fetch('./data/users.json').then(r=>r.json()).catch(()=>[]);
    const centros = await fetch('./data/centros.json').then(r=>r.json()).catch(()=>({}));
    const estrat = await fetch('./data/estratificacion.json').then(r=>r.json()).catch(()=>null);
    const paramsCsv = await fetch('./data/parametros_auditoria.csv').then(r=>r.text()).catch(()=>'');
    set(state=>({ data: {...state.data, usuarios: users, centrosMap: centros, estratificacion: estrat } }));
    // Params parse
    const { parseAuditoriaParams } = await import('../utils/parsers');
    set(state=>({ data: {...state.data, params: parseAuditoriaParams(paramsCsv) }}));
    // Try to fetch ARC and BASE if present (optional)
    try{
      const arcRes = await fetch('./data/ARC_AUDITORIA_MEDICA.csv');
      if (arcRes.ok){
        const file = new File([await arcRes.text()], 'ARC_AUDITORIA_MEDICA.csv', {type:'text/csv'});
        const { parseARCFromCSV } = await import('../utils/parsers');
        const hs = await parseARCFromCSV(file);
        set(state=>({ data: {...state.data, historias: hs} }));
        await idbSet('historias', hs);
      }
    }catch{}
    try{
      const baseCsv = await fetch('./data/BASE_PEDIDOS.csv');
      if (baseCsv.ok){
        const txt = await baseCsv.text();
        const lines = txt.split(/\r?\n/).filter(Boolean);
        const headers = lines.shift();
        const { normalizeDate } = await import('../utils/helpers');
        const rows = lines.map(l=>{
          const [f, c, e, m, a, dp, d2, d3, img, lab, rec, diag] = l.split(',');
          return { fecha: normalizeDate(f), centro: c, especialidad: e, medico: m, admision: a, pedidosImg: Number(img||0), pedidosLab: Number(lab||0), recetas: Number(rec||0), diagnosticos: Number(diag||0) }
        });
        set(state=>({ data: {...state.data, pedidos: rows as any } }));
        await idbSet('pedidos', rows);
      }
    }catch{}
  },
  setUsuarios: (u)=> set(state=>({ data: {...state.data, usuarios: u} })),
  setParams: (p)=> set(state=>({ data: {...state.data, params: p} })),
  setCentros: (m)=> set(state=>({ data: {...state.data, centrosMap: m} })),
  setEstratificacion: (e)=> set(state=>({ data: {...state.data, estratificacion: e} })),
  setHistorias: (h)=> set(state=>({ data: {...state.data, historias: h} })),
  setPedidos: (p)=> set(state=>({ data: {...state.data, pedidos: p} })),
  login: (email, password)=>{
    const u = get().data.usuarios.find(x=>x.email.toLowerCase()===email.toLowerCase() && (x.password||'')===password);
    if (u){ set({ session: { user: u } }); return true; }
    return false;
  },
  logout: ()=> set({ session: null }),
  setFilter: (k,v)=> set(state=>({ filters: {...state.filters, [k]: v } })),
  autoAsignar: ()=>{
    const { historias } = get().data;
    const { usuarios } = get().data;
    const auditors = usuarios.filter(u=>u.rol==='Auditor');
    if (auditors.length===0) return;
    const mes = get().filters.mesISO;
    const inMonth = historias.filter(h=>h.fecha.startsWith(mes));
    // split por especialidad
    const byEsp: Record<string, Historia[]> = {};
    for (const h of inMonth){
      byEsp[h.especialidad] = byEsp[h.especialidad]||[];
      byEsp[h.especialidad].push(h);
    }
    const asign: any[] = [];
    for (const esp of Object.keys(byEsp)){
      const arr = byEsp[esp];
      arr.sort((a,b)=>a.admision.localeCompare(b.admision));
      let i = 0;
      for (const h of arr){
        const auditor = auditors[i % auditors.length];
        asign.push({ admision: h.admision, auditorId: auditor.id, fechaAsignacion: new Date().toISOString() });
        i++;
      }
    }
    set({ asignaciones: asign });
  },
  setAsignaciones: (a)=> set({ asignaciones: a }),
  upsertAuditoria: (a)=>{
    const list = get().auditorias.filter(x=>x.admision!==a.admision);
    set({ auditorias: [...list, a] });
  },
  upsertHallazgo: (h)=>{
    const list = get().hallazgos.filter(x=>x.id!==h.id);
    set({ hallazgos: [...list, h] });
  },
  exportState: ()=> JSON.stringify({
    data: get().data,
    asignaciones: get().asignaciones,
    auditorias: get().auditorias,
    hallazgos: get().hallazgos
  }, null, 2),
  importState: (jsonStr)=>{
    const obj = JSON.parse(jsonStr);
    set({ data: obj.data||get().data, asignaciones: obj.asignaciones||[], auditorias: obj.auditorias||[], hallazgos: obj.hallazgos||[] });
  }
}), { name: 'auditoria-spa-state' }));
