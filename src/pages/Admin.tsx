import React, { useState } from 'react';
import { useAppStore } from '../store';
import { Usuario } from '../types';
import { ARCUpload, ParametrosUpload, EstratificacionUpload, CentrosUpload } from '../components/Uploaders';

export default function Admin(){
  const { data, setUsuarios } = useAppStore();
  const [nuevo, setNuevo] = useState<Usuario>({ id:'', nombre:'', email:'', rol:'Auditor', especialidad:'', centro:'' });

  const addUser = ()=>{
    if (!nuevo.id) nuevo.id = 'u-'+Math.random().toString(36).slice(2,8);
    const exists = data.usuarios.some(u=>u.email.toLowerCase()===nuevo.email.toLowerCase());
    if (exists) return alert('Email existente');
    const list = [...data.usuarios, nuevo];
    setUsuarios(list);
    setNuevo({ id:'', nombre:'', email:'', rol:'Auditor', especialidad:'', centro:'' });
  }

  return (
    <div className="row cols-1">
      <div className="card">
        <h3>Archivos base (carga/actualiza)</h3>
        <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
          <ARCUpload />
          <ParametrosUpload />
          <EstratificacionUpload />
          <CentrosUpload />
        </div>
      </div>
      <div className="card">
        <h3>ABM de usuarios</h3>
        <div className="row cols-3">
          <label>Nombre<input className="input" value={nuevo.nombre} onChange={e=>setNuevo({...nuevo, nombre:e.target.value})} /></label>
          <label>Email<input className="input" value={nuevo.email} onChange={e=>setNuevo({...nuevo, email:e.target.value})} /></label>
          <label>Rol<select className="input" value={nuevo.rol} onChange={e=>setNuevo({...nuevo, rol:e.target.value as any})}><option>Admin</option><option>Auditor</option></select></label>
          <label>Especialidad<input className="input" value={nuevo.especialidad} onChange={e=>setNuevo({...nuevo, especialidad:e.target.value})} /></label>
          <label>Centro<input className="input" value={nuevo.centro} onChange={e=>setNuevo({...nuevo, centro:e.target.value})} /></label>
          <button className="btn" onClick={addUser}>Agregar</button>
        </div>
        <table className="table" style={{marginTop:12}}>
          <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Especialidad</th><th>Centro</th></tr></thead>
          <tbody>{data.usuarios.map(u=>(<tr key={u.id}><td>{u.nombre}</td><td>{u.email}</td><td>{u.rol}</td><td>{u.especialidad}</td><td>{u.centro}</td></tr>))}</tbody>
        </table>
      </div>
    </div>
  )
}
