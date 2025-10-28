import React from 'react';

export default function KPICard({title, value, meta, status}:{title:string, value:string, meta:string, status:'green'|'yellow'|'red'}){
  return (
    <div className="card kpi" role="group" aria-label={title}>
      <div>
        <div style={{fontWeight:600}}>{title}</div>
        <div className="meta">{meta}</div>
      </div>
      <div style={{display:'flex', alignItems:'center', gap:10}}>
        <span className={"badge "+status}>{status.toUpperCase()}</span>
        <div className="value" aria-live="polite">{value}</div>
      </div>
    </div>
  )
}
