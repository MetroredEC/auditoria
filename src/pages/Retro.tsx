import React, { useState } from 'react';
import { useAppStore } from '../store';
import { Hallazgo } from '../types';

export default function Retro(){
  const { hallazgos, upsertHallazgo, data, filters } = useAppStore();
  const [nuevo, setNuevo] = useState<Hallazgo>({
    id: 'H-'+Math.random().toString(36).slice(2,8),
    admision: '',
    severidad: 'Media',
    responsable: '',
    fechaLimite: new Date(Date.now()+7*86400000).toISOString(),
    estado: 'Pendiente',
    evidencia: '',
    creadoEn: new Date().toISOString()
  });

  const add = ()=>{ 
    if (!nuevo.admision) return alert('Ingrese admisión');
    upsertHallazgo(nuevo);
    setNuevo({...nuevo, id:'H-'+Math.random().toString(36).slice(2,8), admision:'', evidencia:''});
  };

  const historiasMes = data.historias.filter(h=>h.fecha.startsWith(filters.mesISO));

  return (
    <div className="row cols-2">
      <div className="card">
        <h3>Nuevo hallazgo</h3>
        <div style={{display:'grid', gap:8}}>
          <label>Admisión
            <select className="input" value={nuevo.admision} onChange={e=>setNuevo({...nuevo, admision:e.target.value})}>
              <option value="">Seleccione</option>
              {historiasMes.map(h=>(<option key={h.admision} value={h.admision}>{h.admision} — {h.medico}</option>))}
            </select>
          </label>
          <label>Severidad
            <select className="input" value={nuevo.severidad} onChange={e=>setNuevo({...nuevo, severidad:e.target.value as any})}>
              <option>Baja</option><option>Media</option><option>Alta</option>
            </select>
          </label>
          <label>Responsable
            <input className="input" value={nuevo.responsable} onChange={e=>setNuevo({...nuevo, responsable:e.target.value})} />
          </label>
          <label>Fecha límite
            <input className="input" type="date" value={nuevo.fechaLimite.slice(0,10)} onChange={e=>setNuevo({...nuevo, fechaLimite: new Date(e.target.value).toISOString()})} />
          </label>
          <label>Evidencia
            <textarea className="input" value={nuevo.evidencia} onChange={e=>setNuevo({...nuevo, evidencia:e.target.value})}></textarea>
          </label>
          <button className="btn" onClick={add}>Agregar</button>
        </div>
      </div>
      <div className="card">
        <h3>Kanban</h3>
        <div className="kanban">
          {(['Pendiente','Enviado','Cerrado'] as const).map(col=>(
            <div key={col} className="col">
              <div style={{fontWeight:600, marginBottom:8}}>{col}</div>
              {hallazgos.filter(h=>h.estado===col).map(h=>(
                <div key={h.id} className="item">
                  <div><strong>{h.admision}</strong> — {h.severidad}</div>
                  <div style={{fontSize:12, color:'#475569'}}>Límite: {h.fechaLimite.slice(0,10)}</div>
                  {h.evidencia && <div style={{fontSize:12, marginTop:6}}>{h.evidencia}</div>}
                  <div style={{display:'flex', gap:6, marginTop:6}}>
                    {col!=='Enviado' && <button className="btn secondary" onClick={()=>upsertHallazgo({...h, estado:'Enviado', actualizadoEn: new Date().toISOString()})}>Marcar Enviado</button>}
                    {col!=='Cerrado' && <button className="btn" onClick={()=>upsertHallazgo({...h, estado:'Cerrado', actualizadoEn: new Date().toISOString()})}>Cerrar</button>}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
