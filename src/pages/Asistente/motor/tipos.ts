/**
 * Tipos del asistente de caracterización.
 *
 * Capas (ver `motor/index.ts`):
 *  - interprete.ts   → «IA»: lee texto libre y propone fuentes.
 *  - conversacion.ts → decide la siguiente pregunta según las respuestas.
 *  - reglas.ts       → valida la clasificación por alcance (no por el nombre).
 *  - catalogo.ts     → cruza con los catálogos oficiales de la plataforma.
 * Nada de aquí calcula emisiones: eso lo hace solo el motor de cálculo.
 */

export type TipoEntidad = 'hogar' | 'empresa' | 'organizacion' | 'proyecto'
export type Alcance = 1 | 2 | 3
export type Actor = 'asistente' | 'reglas' | 'usuario'
export type EstadoFuente = 'sugerida' | 'confirmada' | 'descartada'

export type IconoFuente =
  | 'electricidad'
  | 'calor'
  | 'vehiculo'
  | 'combustion'
  | 'refrigerante'
  | 'proceso'
  | 'transporte'
  | 'compras'
  | 'viaje'
  | 'personas'
  | 'residuos'
  | 'comida'
  | 'hotel'

/** Texto que cambia según el tipo de entidad; `base` sirve para todas. */
export type PorTipo = { base: string } & Partial<Record<TipoEntidad, string>>

export interface OpcionControl {
  id: string
  etiqueta: string
  detalle?: string
  /** `null`: no genera emisiones atribuibles en este inventario. */
  alcance: Alcance | null
  /** Criterio metodológico que justifica el alcance. */
  razon: string
  /** Otra fuente donde sí se contabiliza esta actividad. */
  deriva?: string
  requiereConfirmacion?: boolean
  /** Dato que falta para cerrar la clasificación. */
  pendiente?: string
}

export interface DefinicionFuente {
  id: string
  nombre: string
  icono: IconoFuente
  aplicaA: TipoEntidad[]
  /** Alcance habitual si el usuario no sabe responder la pregunta de control. */
  alcanceBase: Alcance
  /** Alcances que esta fuente puede tener según la metodología. */
  alcancesPermitidos: Alcance[]
  /** Raíces de palabras (sin tildes) que indican la fuente en un texto. */
  claves: string[]
  /** Palabras ambiguas: sugieren la fuente, pero con confianza media. */
  clavesAmbiguas?: string[]
  /** Si la cláusula contiene alguna de estas raíces, no se sugiere por ambigüedad. */
  excluyeSiClausula?: string[]
  pregunta: PorTipo
  porQue: string
  control: { pregunta: PorTipo; porQue: string; opciones: OpcionControl[]; pendienteSiNoSabe: string }
  /** Qué información debe reunir el usuario. */
  datos: string[]
  /** Unidades típicas (orientativas: la unidad válida la fija el factor del catálogo). */
  unidades: string
  explicacion: string
  /** Raíces para encontrarla en el catálogo oficial (`catalogo.ts`). */
  catalogo: string[]
  /** Se omite si otra fuente ya se respondió «no». */
  omitirSi?: { fuenteId: string; existe: 'no' }[]
  /** Fuente que se pregunta enseguida si esta se responde «no». */
  siNoPregunta?: string
}

/**
 * Palabra o frase del vocabulario (`datos/lexico.csv`) que apunta a una fuente.
 * Se compara como palabra completa, sin tildes ni mayúsculas.
 */
export interface TerminoLexico {
  termino: string
  fuenteId: string
  /** `null`: sirve para cualquier tipo de entidad. */
  entidades: TipoEntidad[] | null
  confianza: 'alta' | 'media'
}

export interface Deteccion {
  fuenteId: string
  evidencia: string
  posicion: number
  confianza: 'alta' | 'media'
}

export interface RespuestaFuente {
  existe?: 'si' | 'no' | 'no_se'
  control?: string
}

export interface AjusteFuente {
  estado?: EstadoFuente
  descripcion?: string
}

export interface EventoTraza {
  t: string
  actor: Actor
  accion: string
  detalle: string
}

export type PasoAsistente = 'conversacion' | 'diagnostico' | 'preparacion'

export interface Caracterizacion {
  id: string
  version: 1
  tipo: TipoEntidad
  descripcion: string
  detectadas: Deteccion[]
  respuestas: Record<string, RespuestaFuente>
  /** Orden en que se respondió, para poder volver atrás. */
  pila: string[]
  ajustes: Record<string, AjusteFuente>
  bitacora: EventoTraza[]
  paso: PasoAsistente
  organizacionId: string
  creada: string
  actualizada: string
}

export interface FuenteCandidata {
  id: string
  nombre: string
  icono: IconoFuente
  alcance: Alcance | null
  estado: EstadoFuente
  /** Quién la propuso: texto interpretado, regla derivada o respuesta del usuario. */
  origen: Actor
  evidencia?: string
  descripcion: string
  razon: string
  requiereConfirmacion: boolean
  pendientes: string[]
  datos: string[]
  unidades: string
  explicacion: string
  /** El usuario cambió su estado o descripción. */
  ajustada: boolean
}

export interface OpcionPregunta {
  id: string
  etiqueta: string
  detalle?: string
}

export interface Pregunta {
  clave: string
  fuenteId: string
  fase: 'existencia' | 'control'
  texto: string
  porQue: string
  intro?: string
  opciones: OpcionPregunta[]
}
