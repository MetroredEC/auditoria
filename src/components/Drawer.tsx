import React from 'react';
import { Auditoria, Historia } from '../types';

export default function Drawer({open, onClose, title, children}:{open:boolean, onClose:()=>void, title:string, children:React.ReactNode}){
  if (!open) return null;
  return (
    <div className="drawer" role="dialog" aria-modal="true" aria-label={title}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
        <h3 style={{margin:0}}>{title}</h3>
        <button className="btn secondary" onClick={onClose} aria-label="Cerrar">Cerrar</button>
      </div>
      {children}
    </div>
  )
}
