import React, { useMemo, useState } from 'react';
import { useAppStore } from '../store';
import { Asignacion } from '../types';

export default function Asignaciones(){
  const { data, asignaciones, setAsignaciones, autoAsignar, filters } = useAppStore();
  const [search, setSearch] = useState('');
  const historiasMes = data.historias.filter(h=>h.fecha.startsWith(filters.mesISO));
  const auditors = data.usuarios.filter(u=>u.rol==='Auditor');

  const asignByAdm = useMemo(()=>{
    const map = new Map<string, Asignacion>();
    for (const a of asignaciones) map.set(a.admision, a);
    return map;
  }, [asignaciones]);

  const rows = historiasMes.filter(h=>!search || h.admision.includes(search) || h.medico.toLowerCase().includes(search.toLowerCase()));

  const onChangeAuditor = (adm: string, auditorId: string)=>{
    const other = asignaciones.filter(a=>a.admision!==adm);
    const nuevo: Asignacion = { admision: adm, auditorId, fechaAsignacion: new Date().toISOString() };
    setAsignaciones([...other, nuevo]);
  }

  return (
    <div className="row cols-1">
      <div className="card" style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
        <div>
          <button className="btn" onClick={()=>autoAsignar()}>Auto-asignar balanceado</button>
          <span style={{marginLeft:12, color:'#475569'}}>Round-robin por especialidad con residuo al de menor carga</span>
        </div>
        <div>
          <input className="input" placeholder="Buscar por admisión o médico" value={search} onChange={e=>setSearch(e.target.value)} />
        </div>
      </div>
      <div className="card">
        <table className="table" aria-label="Tabla de asignaciones">
          <thead>
            <tr><th>Fecha</th><th>Admision</th><th>Centro</th><th>Especialidad</th><th>Médico</th><th>Auditor</th></tr>
          </thead>
          <tbody>
            {rows.map(h=>{
              const a = asignByAdm.get(h.admision);
              return (
                <tr key={h.admision}>
                  <td>{h.fecha.slice(0,10)}</td>
                  <td>{h.admision}</td>
                  <td>{h.centro}</td>
                  <td>{h.especialidad}</td>
                  <td>{h.medico}</td>
                  <td>
                    <select className="input" value={a?.auditorId||''} onChange={e=>onChangeAuditor(h.admision, e.target.value)}>
                      <option value="">Sin asignar</option>
                      {auditors.map(u=>(<option key={u.id} value={u.id}>{u.nombre}</option>))}
                    </select>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
