import React, { useMemo, useState } from 'react';
import { BasePedidosUpload } from '../components/Uploaders';
import { useAppStore } from '../store';
import dayjs from 'dayjs';

type Alerta = {
  tipo: 'RECONSULTA_7D'|'EXCESO_MED'|'EXCESO_LAB'|'EXCESO_IMG'|'NO_RESOLUBLE';
  admision: string;
  fecha: string;
  especialidad: string;
  medico: string;
  detalle: string;
};

export default function Pedidos(){
  const { data, filters } = useAppStore();
  const [alertas, pendientes] = useMemo(()=>{
    const pedidos = data.pedidos.filter(p=>p.fecha.startsWith(filters.mesISO));
    const historiasMap = new Map(data.historias.map(h=>[h.admision, h]));
    const res: Alerta[] = [];
    const nores: Alerta[] = [];

    const pacienteByAdm = new Map<string,string>();
    for (const p of pedidos){
      const h = historiasMap.get(p.admision);
      if (h) pacienteByAdm.set(p.admision, h.pacienteIdHash);
      else nores.push({tipo:'NO_RESOLUBLE', admision: p.admision, fecha:p.fecha, especialidad:p.especialidad, medico:p.medico, detalle:'No se pudo resolver paciente (sin HISTORIA CLINICA)'});
    }

    const byKey: Record<string,{fecha:string, adm:string, med:string, esp:string}[]> = {};
    for (const p of pedidos){
      const pid = pacienteByAdm.get(p.admision);
      if (!pid) continue;
      const key = pid+'|'+p.especialidad;
      byKey[key] = byKey[key]||[];
      byKey[key].push({fecha:p.fecha, adm:p.admision, med:p.medico, esp:p.especialidad});
    }
    for (const key of Object.keys(byKey)){
      const arr = byKey[key].sort((a,b)=>a.fecha.localeCompare(b.fecha));
      for (let i=1;i<arr.length;i++){
        const prev = dayjs(arr[i-1].fecha);
        const curr = dayjs(arr[i].fecha);
        if (curr.diff(prev,'day')<=7){
          res.push({tipo:'RECONSULTA_7D', admision: arr[i].adm, fecha: arr[i].fecha, especialidad: arr[i].esp, medico: arr[i].med, detalle: 'Reconsulta <= 7 días en misma especialidad'});
          break;
        }
      }
    }

    for (const p of pedidos){
      if (p.recetas>5) res.push({tipo:'EXCESO_MED', admision:p.admision, fecha:p.fecha, especialidad:p.especialidad, medico:p.medico, detalle:'# recetas > 5'});
      if (p.pedidosLab>=5) res.push({tipo:'EXCESO_LAB', admision:p.admision, fecha:p.fecha, especialidad:p.especialidad, medico:p.medico, detalle:'# lab ≥ 5'});
      if (p.pedidosImg>=2) res.push({tipo:'EXCESO_IMG', admision:p.admision, fecha:p.fecha, especialidad:p.especialidad, medico:p.medico, detalle:'# imagen ≥ 2'});
    }

    return [res, nores];
  }, [data.pedidos, data.historias, filters.mesISO]);

  const exportCSV = ()=>{
    const header = 'tipo,fecha,admision,especialidad,medico,detalle\n';
    const body = alertas.map(a=>[a.tipo, a.fecha.slice(0,10), a.admision, a.especialidad, a.medico, a.detalle].join(',')).join('\n');
    const csv = header+body;
    const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'alertas.csv'; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="row cols-1">
      <div className="card" style={{display:'flex', gap:8, alignItems:'center', justifyContent:'space-between'}}>
        <div><BasePedidosUpload /></div>
        <div style={{display:'flex', gap:8}}>
          <button className="btn ghost" onClick={exportCSV}>Exportar CSV</button>
        </div>
        <div>Alertas: reconsulta 7 días, exceso de medicación (&gt;5), laboratorio (≥5), imagen (≥2).</div>
      </div>

      <div className="row cols-2">
        <div className="card">
          <h3>Alertas</h3>
          <table className="table"><thead><tr><th>Tipo</th><th>Fecha</th><th>Adm</th><th>Esp</th><th>Médico</th><th>Detalle</th></tr></thead>
          <tbody>{alertas.map((a,i)=>(<tr key={i}><td>{a.tipo}</td><td>{a.fecha.slice(0,10)}</td><td>{a.admision}</td><td>{a.especialidad}</td><td>{a.medico}</td><td>{a.detalle}</td></tr>))}</tbody></table>
        </div>
        <div className="card">
          <h3>Pendientes por falta de datos</h3>
          <table className="table"><thead><tr><th>Fecha</th><th>Adm</th><th>Esp</th><th>Médico</th><th>Detalle</th></tr></thead>
          <tbody>{pendientes.map((a,i)=>(<tr key={i}><td>{a.fecha.slice(0,10)}</td><td>{a.admision}</td><td>{a.especialidad}</td><td>{a.medico}</td><td>{a.detalle}</td></tr>))}</tbody></table>
        </div>
      </div>
    </div>
  )
}
