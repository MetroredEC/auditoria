import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';

export default function Login(){
  const [email, setEmail] = useState('admin@demo.local');
  const [password, setPassword] = useState('Admin123!');
  const login = useAppStore(s=>s.login);
  const navigate = useNavigate();
  const onSubmit = (e: React.FormEvent)=>{
    e.preventDefault();
    const ok = login(email, password);
    if (ok) navigate('/');
    else alert('Credenciales inválidas');
  }
  return (
    <div style={{display:'grid',placeItems:'center',height:'100%'}}>
      <form onSubmit={onSubmit} className="card" style={{width:360}}>
        <h2>Ingreso (simulado)</h2>
        <p style={{fontSize:12, color:'#475569'}}>Demo UI en GitHub Pages; no subir datos reales/PII.</p>
        <label>Email<br/><input className="input" value={email} onChange={e=>setEmail(e.target.value)} /></label><br/>
        <label>Clave<br/><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} /></label><br/>
        <button className="btn" type="submit">Entrar</button>
        <p style={{fontSize:12, color:'#475569', marginTop:8}}>Usuarios demo: admin@demo.local / Admin123! &nbsp;|&nbsp; auditor@demo.local / Auditor123!</p>
      </form>
    </div>
  );
}
