import React from 'react';
import { useAppStore } from '../store';
import { parseARCFromCSV, parsePedidosFromXLSX, readTextFile, parseAuditoriaParams } from '../utils/parsers';

export function ARCUpload(){
  const setHistorias = useAppStore(s=>s.setHistorias);
  const onFile = async (f: File)=>{
    const historias = await parseARCFromCSV(f);
    setHistorias(historias);
    alert('ARC_AUDITORIA_MEDICA cargado: '+historias.length+' filas.');
  }
  return <FileInput label="ARC_AUDITORIA_MEDICA.csv" accept=".csv" onFile={onFile} />
}

export function BasePedidosUpload(){
  const setPedidos = useAppStore(s=>s.setPedidos);
  const onFile = async (f: File)=>{
    const pedidos = await parsePedidosFromXLSX(f, 'Export');
    setPedidos(pedidos);
    alert('BASE PEDIDOS cargado: '+pedidos.length+' filas.');
  }
  return <FileInput label="BASE PEDIDOS.xlsx" accept=".xlsx" onFile={onFile} />
}

export function ParametrosUpload(){
  const setParams = useAppStore(s=>s.setParams);
  const onFile = async (f: File)=>{
    const txt = await readTextFile(f);
    setParams(parseAuditoriaParams(txt));
    alert('Parámetros de auditoría actualizados');
  }
  return <FileInput label="parametros_auditoria.csv" accept=".csv" onFile={onFile} />
}

export function EstratificacionUpload(){
  const setEstratificacion = useAppStore(s=>s.setEstratificacion);
  const onFile = async (f: File)=>{
    const txt = await readTextFile(f);
    setEstratificacion(JSON.parse(txt));
    alert('estratificacion.json actualizado');
  }
  return <FileInput label="estratificacion.json" accept=".json" onFile={onFile} />
}

export function CentrosUpload(){
  const setCentros = useAppStore(s=>s.setCentros);
  const onFile = async (f: File)=>{
    const txt = await readTextFile(f);
    setCentros(JSON.parse(txt));
    alert('centros.json actualizado');
  }
  return <FileInput label="centros.json" accept=".json" onFile={onFile} />
}

function FileInput({label, accept, onFile}:{label:string, accept:string, onFile:(f:File)=>void}){
  return (
    <label className="btn ghost" style={{cursor:'pointer'}}>
      {label}
      <input className="sr-only" type="file" accept={accept} onChange={e=>{
        const f = e.target.files?.[0]; if (f) onFile(f);
        e.currentTarget.value = '';
      }} />
    </label>
  )
}
