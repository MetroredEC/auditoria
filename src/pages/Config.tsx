import React from 'react';
import { useAppStore } from '../store';

export default function Config(){
  const { exportState, importState, filters, setFilter } = useAppStore();
  const download = ()=>{
    const blob = new Blob([exportState()], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'estado_auditoria.json'; a.click();
    URL.revokeObjectURL(url);
  }
  const upload = async (file: File)=>{
    const txt = await file.text();
    importState(txt);
    alert('Estado importado');
  }
  return (
    <div className="row cols-1">
      <div className="card">
        <h3>Privacidad</h3>
        <label><input type="checkbox" checked={filters.showPII} onChange={e=>setFilter('showPII', e.target.checked)} /> Mostrar datos reales (local)</label>
        <p style={{fontSize:12, color:'#475569'}}>Por defecto se enmascaran nombres e historia clínica.</p>
      </div>
      <div className="card">
        <h3>Exportar/Importar estado</h3>
        <div style={{display:'flex', gap:8}}>
          <button className="btn" onClick={download}>Exportar JSON</button>
          <label className="btn ghost">Importar JSON
            <input className="sr-only" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0]; if(f) upload(f); e.currentTarget.value=''}}/>
          </label>
        </div>
      </div>
      <div className="card">
        <p style={{fontSize:12, color:'#475569'}}>Esta es una demo UI estática. Publicable en GitHub Pages. No hay backend ni escritura en servidor.</p>
      </div>
    </div>
  )
}
