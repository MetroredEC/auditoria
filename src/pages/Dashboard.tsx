import React, { useMemo, useState } from 'react';
import { useAppStore } from '../store';
import KPICard from '../components/KPICard';
import Drawer from '../components/Drawer';
import dayjs from 'dayjs';\nimport jsPDF from 'jspdf';\nimport html2canvas from 'html2canvas';

function statusColor(actual: number, meta: number, invert=false): 'green'|'yellow'|'red' {
  const ok = invert ? actual <= meta : actual >= meta;
  const near = invert ? actual <= meta + 0.05 : actual >= meta - 0.05;
  if (ok) return 'green';
  if (near) return 'yellow';
  return 'red';
}

type Ficha = {
  medico: string;
  especialidad: string;
  centro: string;
  ciudad: string;
  score: number;
  historias: { admision:string, fecha:string, score:number }[];
};

export default function Dashboard(){
  const { data, filters, auditorias, asignaciones, hallazgos } = useAppStore();
  const mes = filters.mesISO;
  const historiasMes = data.historias.filter(h=>h.fecha.startsWith(mes));
  const auditoriasMes = auditorias.filter(a=>a.fecha.startsWith(mes));
  const pedidosMes = data.pedidos.filter(p=>p.fecha.startsWith(mes));
  const [selMedico, setSelMedico] = useState<string>('');

  const kpis = useMemo(()=>{
    const totalAuditadas = auditoriasMes.length || 0;
    const hc90 = auditoriasMes.filter(a=>a.score>=0.9).length;
    const regClinico = totalAuditadas? (hc90/totalAuditadas):0;

    const svKey = 'signos_vitales_completos';
    const svCount = auditoriasMes.filter(a=>a.parametros[svKey]===1).length;
    const svPct = totalAuditadas? (svCount/totalAuditadas):0;

    const pertKey = 'pertinencia_examenes';
    const pertCount = auditoriasMes.filter(a=>a.parametros[pertKey]===1).length;
    const pertPct = totalAuditadas? (pertCount/totalAuditadas):0;

    const guiasKey = 'adherencia_guias';
    const guiaCount = auditoriasMes.filter(a=>a.parametros[guiasKey]===1).length;
    const guiaPct = totalAuditadas? (guiaCount/totalAuditadas):0;

    const planif = asignaciones.filter(a=>a.fechaAsignacion.startsWith(mes)).length || 0;
    const real = totalAuditadas;
    const cumplAud = planif? (real/planif):0;

    const req = hallazgos.filter(h=>['Media','Alta'].includes(h.severidad) || true).length; // demo: todos
    const timely = hallazgos.filter(h=> (h.estado!=='Pendiente') && dayjs(h.actualizadoEn||h.creadoEn).isBefore(dayjs(h.fechaLimite)) ).length;
    const retroPct = req? (timely/req):0;

    const pedidos = pedidosMes.slice().sort((a,b)=>a.fecha.localeCompare(b.fecha));
    const byKey: Record<string,string[]> = {};
    for (const p of pedidos){
      const key = (p as any).pacienteIdHash? `${(p as any).pacienteIdHash}|${p.especialidad}` : `${p.admision}|${p.especialidad}`;
      byKey[key] = byKey[key] || [];
      byKey[key].push(p.fecha);
    }
    let reconsultas = 0;
    let pacientesUnicos = new Set<string>();
    for (const k of Object.keys(byKey)){
      const fechas = byKey[k].sort();
      pacientesUnicos.add(k.split('|')[0]);
      for (let i=1;i<fechas.length;i++){
        const prev = dayjs(fechas[i-1]);
        const curr = dayjs(fechas[i]);
        if (curr.diff(prev,'day') <= 30) { reconsultas++; break; }
      }
    }
    const reconsultaPct = pacientesUnicos.size? (reconsultas / pacientesUnicos.size) : 0;

    const totalLab = pedidosMes.reduce((s,p)=>s+p.pedidosLab,0);
    const totalImg = pedidosMes.reduce((s,p)=>s+p.pedidosImg,0);
    const totalCons = pedidosMes.length || 1;
    const promLab = totalLab/totalCons;
    const promImg = totalImg/totalCons;

    return { regClinico, svPct, pertPct, guiaPct, cumplAud, retroPct, reconsultaPct, totalLab, totalImg, promLab, promImg, totalAuditadas };
  }, [auditoriasMes, asignaciones, hallazgos, data.pedidos, filters])

  // Desgloses por ciudad/especialidad/médico
  const centrosMap = data.centrosMap || {};
  const ciudades = useMemo(()=>{
    const map: Record<string, {auditadas:number, scoreProm:number, count:number}> = {};
    for (const a of auditoriasMes){
      const h = historiasMes.find(h=>h.admision===a.admision);
      if (!h) continue;
      const city = centrosMap[h.centro] || h.centro;
      const m = map[city] || {auditadas:0, scoreProm:0, count:0};
      m.auditadas += 1; m.scoreProm += a.score; m.count +=1;
      map[city] = m;
    }
    return Object.entries(map).map(([ciudad,v])=>({ ciudad, auditadas:v.auditadas, score:(v.count? v.scoreProm/v.count:0) }));
  }, [auditoriasMes, historiasMes, centrosMap]);

  const especialidades = useMemo(()=>{
    const map: Record<string,{auditadas:number, scoreProm:number, count:number}> = {};
    for (const a of auditoriasMes){
      const h = historiasMes.find(h=>h.admision===a.admision);
      if (!h) continue;
      const esp = h.especialidad;
      const m = map[esp] || {auditadas:0, scoreProm:0, count:0};
      m.auditadas += 1; m.scoreProm += a.score; m.count +=1;
      map[esp] = m;
    }
    return Object.entries(map).map(([esp,v])=>({ especialidad: esp, auditadas:v.auditadas, score:(v.count? v.scoreProm/v.count:0)}));
  }, [auditoriasMes, historiasMes]);

  const medicos = useMemo(()=>{
    const map: Record<string,{esp:string, centro:string, ciudad:string, scoreProm:number, count:number}> = {};
    for (const a of auditoriasMes){
      const h = historiasMes.find(h=>h.admision===a.admision);
      if (!h) continue;
      const key = h.medico;
      const city = centrosMap[h.centro] || h.centro;
      const m = map[key] || { esp:h.especialidad, centro:h.centro, ciudad: city, scoreProm:0, count:0 };
      m.scoreProm += a.score; m.count +=1;
      map[key] = m;
    }
    return Object.entries(map).map(([medico,v])=>({ medico, ...v, score:(v.count? v.scoreProm/v.count:0)}));
  }, [auditoriasMes, historiasMes, centrosMap]);

  const ficha: Ficha | null = useMemo(()=>{
    if (!selMedico) return null;
    const info = medicos.find(m=>m.medico===selMedico);
    if (!info) return null;
    const hs = auditoriasMes.map(a=>({a, h: historiasMes.find(h=>h.admision===a.admision)}))
      .filter(x=>x.h && x.h!.medico===selMedico);
    return {
      medico: selMedico,
      especialidad: info.esp,
      centro: info.centro,
      ciudad: info.ciudad,
      score: info.score,
      historias: hs.map(x=>({ admision: x.h!.admision, fecha: x.a.fecha, score: x.a.score }))
    }
  }, [selMedico, medicos, auditoriasMes, historiasMes]);

  return (
    <>
      <div className="row cols-3">
        <KPICard title="# auditorías realizadas" value={String(kpis.totalAuditadas)} meta="Tendencia mensual" status="green" />
        <KPICard title="Calidad registro clínico" value={(kpis.regClinico*100).toFixed(1)+'%'} meta="Meta ≥ 85%" status={statusColor(kpis.regClinico, 0.85)} />
        <KPICard title="Eficiencia en signos vitales" value={(kpis.svPct*100).toFixed(1)+'%'} meta="Meta ≥ 90%" status={statusColor(kpis.svPct, 0.90)} />
        <KPICard title="Pertinencia exámenes" value={(kpis.pertPct*100).toFixed(1)+'%'} meta="Meta > 90%" status={statusColor(kpis.pertPct, 0.90)} />
        <KPICard title="Adherencia a guías" value={(kpis.guiaPct*100).toFixed(1)+'%'} meta="Meta ≥ 90%" status={statusColor(kpis.guiaPct, 0.90)} />
        <KPICard title="Cumpl. auditorías por auditor" value={(kpis.cumplAud*100).toFixed(1)+'%'} meta="Meta > 95%" status={statusColor(kpis.cumplAud, 0.95)} />
        <KPICard title="Retroalimentación oportuna" value={(kpis.retroPct*100).toFixed(1)+'%'} meta="Meta ≥ 90%" status={statusColor(kpis.retroPct, 0.90)} />
        <KPICard title="Reconsulta mensual" value={(kpis.reconsultaPct*100).toFixed(1)+'%'} meta="Objetivo: baja" status={statusColor(1-kpis.reconsultaPct, 1-0.15)} />
        <div className="card">
          <div style={{fontWeight:600, marginBottom:8}}>Uso de exámenes (BASE PEDIDOS)</div>
          <div>Laboratorios total/promedio por consulta: <strong>{kpis.totalLab}</strong> / <strong>{kpis.promLab.toFixed(1)}</strong></div>
          <div>Imágenes total/promedio por consulta: <strong>{kpis.totalImg}</strong> / <strong>{kpis.promImg.toFixed(1)}</strong></div>
        </div>
      </div>

      <div className="row cols-3" style={{marginTop:12}}>
        <div className="card">
          <h3>Desglose por ciudad</h3>
          <table className="table"><thead><tr><th>Ciudad</th><th># Auditadas</th><th>Score prom.</th></tr></thead>
          <tbody>{ciudades.map(c=>(<tr key={c.ciudad}><td>{c.ciudad}</td><td>{c.auditadas}</td><td>{(c.score*100).toFixed(1)}%</td></tr>))}</tbody></table>
        </div>
        <div className="card">
          <h3>Desglose por especialidad</h3>
          <table className="table"><thead><tr><th>Especialidad</th><th># Auditadas</th><th>Score prom.</th></tr></thead>
          <tbody>{especialidades.map(e=>(<tr key={e.especialidad}><td>{e.especialidad}</td><td>{e.auditadas}</td><td>{(e.score*100).toFixed(1)}%</td></tr>))}</tbody></table>
        </div>
        <div className="card">
          <h3>Desglose por médico</h3>
          <table className="table"><thead><tr><th>Médico</th><th>Especialidad</th><th>Centro</th><th>Score prom.</th></tr></thead>
          <tbody>{medicos.map(m=>(
            <tr key={m.medico} style={{cursor:'pointer'}} onClick={()=>setSelMedico(m.medico)}>
              <td>{m.medico}</td><td>{m.esp}</td><td>{m.centro}</td><td>{(m.score*100).toFixed(1)}%</td>
            </tr>
          ))}</tbody></table>
          <p style={{fontSize:12, color:'#475569'}}>Click en un médico para ver ficha lateral.</p>
        </div>
      </div>

      <Drawer open={!!selMedico} onClose={()=>setSelMedico('')} title="Ficha de médico">
        {(() => {
          if (!ficha) return <p>Seleccione un médico</p>;
          return (
            <div>
              <div style={{marginBottom:8}}><strong>{ficha.medico}</strong> — {ficha.especialidad}</div>
              <div style={{fontSize:12, color:'#475569'}}>{ficha.centro} • {ficha.ciudad}</div>
              <div style={{margin:'8px 0'}}>Score agregado: <strong>{(ficha.score*100).toFixed(1)}%</strong></div>
<div style={{display:'flex', gap:8, marginBottom:8}}>
  <button className="btn secondary" onClick={async()=>{
    const el = document.querySelector('.drawer');
    if (!el) return;
    const canvas = await html2canvas(el as HTMLElement, {scale:2});
    const img = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p','mm','a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const imgWidth = pageWidth-20;
    const imgHeight = canvas.height * imgWidth / canvas.width;
    pdf.text('Reporte por médico: '+(ficha?.medico||''), 10, 10);
    pdf.addImage(img, 'PNG', 10, 16, imgWidth, imgHeight);
    pdf.save('reporte_medico_'+(ficha?.medico||'')+'.pdf');
  }}>Exportar PDF</button>
</div>
              <div className="card">
                <div style={{fontWeight:600}}>HC auditadas</div>
                <table className="table"><thead><tr><th>Admision</th><th>Fecha</th><th>Score</th></tr></thead>
                <tbody>{ficha.historias.map(h=>(<tr key={h.admision}><td>{h.admision}</td><td>{h.fecha.slice(0,10)}</td><td>{(h.score*100).toFixed(1)}%</td></tr>))}</tbody></table>
              </div>
            </div>
          );
        })()}
      </Drawer>
    </>
  )
}
