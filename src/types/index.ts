export interface Historia {
  admision: string;
  fecha: string; // ISO
  centro: string;
  especialidad: string;
  medico: string;
  pacienteIdHash: string;
  pacienteMasked: string;
  pacienteReal?: string;
  historia?: string;
}

export interface Asignacion {
  admision: string;
  auditorId: string;
  fechaAsignacion: string; // ISO
}

export interface AuditoriaParam {
  id: string;
  categoria: string;
  parametro: string;
  clave_kpi?: 'signos_vitales_completos' | 'pertinencia_examenes' | 'adherencia_guias';
  descripcion?: string;
}

export interface Auditoria {
  admision: string;
  auditorId: string;
  fecha: string; // ISO
  parametros: Record<string, 0 | 1 | null>;
  comentarios?: Record<string, string>;
  score: number;
  recomendacion?: string;
}

export type Severidad = 'Baja'|'Media'|'Alta';
export type EstadoHallazgo = 'Pendiente'|'Enviado'|'Cerrado';

export interface Hallazgo {
  id: string;
  admision: string;
  severidad: Severidad;
  responsable: string; // medico o auditor
  fechaLimite: string; // ISO
  estado: EstadoHallazgo;
  evidencia?: string;
  creadoEn: string; // ISO
  actualizadoEn?: string; // ISO
}

export interface Pedido {
  admision: string;
  fecha: string; // ISO
  centro: string;
  especialidad: string;
  medico: string;
  pedidosImg: number;
  pedidosLab: number;
  recetas: number;
  diagnosticos: number;
  pacienteIdHash?: string;
}

export type Rol = 'Admin'|'Auditor';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  password?: string; // solo demo
  rol: Rol;
  especialidad?: string;
  centro?: string;
}
