import React, { useMemo, useState } from 'react';
import { useAppStore } from '../store';
import { Auditoria, AuditoriaParam } from '../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

function calcScore(params: Record<string, 0|1|null>): number {
  const keys = Object.keys(params);
  let pos = 0, denom = 0;
  for (const k of keys){
    const v = params[k];
    if (v!==null){ denom++; if (v===1) pos++; }
  }
  if (!denom) return 0;
  return pos/denom;
}

export default function Auditorias(){
  const { data, asignaciones, auditorias, upsertAuditoria, session, filters } = useAppStore();
  const myId = session?.user.id;
  const misAsig = asignaciones.filter(a=>a.auditorId===myId);
  const historiasMes = data.historias.filter(h=>h.fecha.startsWith(filters.mesISO));
  const misHistorias = historiasMes.filter(h=>misAsig.some(a=>a.admision===h.admision));

  const [sel, setSel] = useState<string>('');
  const historia = misHistorias.find(h=>h.admision===sel);
  const anterior = auditorias.find(a=>a.admision===sel);

  const [form, setForm] = useState<Record<string, 0|1|null>>(()=> anterior?.parametros || Object.fromEntries(data.params.map(p=>[p.id, null as any])));
  const [coment, setComent] = useState<Record<string,string>>(()=> anterior?.comentarios || {});
  const score = useMemo(()=>calcScore(form), [form]);

  const save = ()=>{
    if (!historia || !myId) return;
    const rec: Auditoria = { admision: historia.admision, auditorId: myId, fecha: new Date().toISOString(), parametros: form, comentarios: coment, score, recomendacion: '' };
    upsertAuditoria(rec);
    alert('Guardado');
  }

  const exportPDF = async ()=>{
    const el = document.getElementById('audit-form');
    if (!el) return;
    const canvas = await html2canvas(el as HTMLElement, { scale: 2 });
    const img = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p','mm','a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth-20;
    const imgHeight = canvas.height * imgWidth / canvas.width;
    pdf.setFontSize(12);
    pdf.text('Reporte de Auditoría: '+(historia?.admision||''), 10, 10);
    pdf.addImage(img, 'PNG', 10, 16, imgWidth, imgHeight);
    pdf.save('auditoria_'+(historia?.admision||'')+'.pdf');
  }

  const exportCSV = ()=>{
    const rows = auditorias.filter(a=>a.auditorId===myId && a.fecha.startsWith(filters.mesISO));
    const header = 'admision,fecha,score\n';
    const body = rows.map(r=>[r.admision, r.fecha.slice(0,10), (r.score*100).toFixed(1)+'%'].join(',')).join('\n');
    const csv = header+body;
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'auditorias.csv'; a.click(); URL.revokeObjectURL(url);
  }

  const setVal = (id:string, v:0|1|null)=> setForm({...form, [id]: v});
  const setCom = (id:string, v:string)=> setComent({...coment, [id]: v});

  return (
    <div className="row cols-2">
      <div className="card" id="audit-form">
        <div style={{display:'flex', gap:8, alignItems:'center'}}>
          <select className="input" value={sel} onChange={e=>setSel(e.target.value)}>
            <option value="">Seleccione admisión</option>
            {misHistorias.map(h=>(<option key={h.admision} value={h.admision}>{h.admision} — {h.especialidad} — {h.medico}</option>))}
          </select>
          {historia && <span>Paciente: {filters.showPII ? (historia.pacienteReal || historia.historia || historia.pacienteMasked) : historia.pacienteMasked}</span>}
        </div>
        <div style={{marginTop:12, fontWeight:600}}>Score actual: {(score*100).toFixed(1)}%</div>
        {historia ? <div>
          <Form params={data.params} form={form} coment={coment} onVal={setVal} onCom={setCom} />
        </div> : <p>Elija una admisión para iniciar auditoría.</p>}
      </div>
      <div className="card">
        <h3>Mis auditorías del mes</h3>
        <div style={{display:'flex', gap:8, marginBottom:8}}>
          <button className="btn" onClick={save}>Guardar</button>
          <button className="btn secondary" onClick={exportPDF}>Exportar PDF (HC)</button>
          <button className="btn ghost" onClick={exportCSV}>Exportar CSV</button>
        </div>
        <table className="table">
          <thead><tr><th>Admision</th><th>Fecha</th><th>Score</th></tr></thead>
          <tbody>
            {auditorias.filter(a=>a.auditorId===myId && a.fecha.startsWith(filters.mesISO)).map(a=>(
              <tr key={a.admision}><td>{a.admision}</td><td>{a.fecha.slice(0,10)}</td><td>{(a.score*100).toFixed(1)}%</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Form({params, form, coment, onVal, onCom}:{params: AuditoriaParam[], form: Record<string,0|1|null>, coment:Record<string,string>, onVal:(id:string,v:0|1|null)=>void, onCom:(id:string,v:string)=>void}){
  const cats = Array.from(new Set(params.map(p=>p.categoria)));
  return (
    <div>
      {cats.map(cat=>(
        <div key={cat} style={{margin:'12px 0'}}>
          <div style={{fontWeight:600, marginBottom:6}}>{cat}</div>
          <table className="table">
            <thead><tr><th>Parámetro</th><th>1/0/NA</th><th>Comentarios</th></tr></thead>
            <tbody>
              {params.filter(p=>p.categoria===cat).map(p=>(
                <tr key={p.id}>
                  <td><div style={{fontWeight:500}}>{p.parametro}</div><div style={{fontSize:12, color:'#475569'}}>{p.descripcion}</div></td>
                  <td>
                    <div style={{display:'flex', gap:6}}>
                      <label><input type="radio" name={p.id} checked={form[p.id]===1} onChange={()=>onVal(p.id,1)} /> Sí</label>
                      <label><input type="radio" name={p.id} checked={form[p.id]===0} onChange={()=>onVal(p.id,0)} /> No</label>
                      <label><input type="radio" name={p.id} checked={form[p.id]===null} onChange={()=>onVal(p.id,null)} /> NA</label>
                    </div>
                  </td>
                  <td><input className="input" placeholder="Comentario" value={coment[p.id]||''} onChange={e=>onCom(p.id, e.target.value)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}
