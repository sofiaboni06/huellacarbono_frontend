import { api } from './api'

/**
 * Estadísticas de huella de carbono (`/calculos-carbono/estadisticas`).
 *
 * Los montos llegan como texto decimal (kg y t CO2e) y se conservan así para
 * mostrarlos; solo se convierten a número para dibujar las gráficas. Un monto
 * `null` significa «sin cálculo» o «sin resultados con los filtros», nunca cero.
 */

export type TipoAcceso = 'TOTAL' | 'PARCIAL'
export type EstadoPeriodo = 'SIN_CALCULO' | 'SIN_RESULTADOS_EN_FILTRO' | 'CON_RESULTADOS'

export interface OrganizacionEstadisticas {
  id: number
  nombre: string
}

export interface OpcionesEstadisticas {
  organizacion: OrganizacionEstadisticas
  acceso: { tipo: TipoAcceso; sedeIds: number[] }
  sedes: { id: number; nombre: string; activa: boolean }[]
  periodos: {
    id: number
    nombre: string
    fechaInicio: string
    fechaFin: string
    estado: string
    tieneCalculo: boolean
  }[]
  alcances: { id: number; codigo: string | null; nombre: string }[]
  fuentes: { id: number; codigo: string | null; nombre: string; categoria: string | null }[]
  actividadesOperativas: {
    id: number
    nombre: string
    proceso: string | null
    sedeId: number | null
    sede: string | null
  }[]
  categoriasEmision: { id: number; codigo: string | null; nombre: string; alcanceId: number | null }[]
}

export interface FiltrosEstadisticas {
  organizacionId: number
  sedeId: number | null
  periodoIds: number[]
  alcanceIds: number[]
  fuenteIds: number[]
  actividadOperativaIds: number[]
  categoriaEmisionIds: number[]
}

interface Grupo {
  kgCo2e: string
  tCo2e: string
  porcentaje: number
  lineas: number
}

export interface GrupoAlcance extends Grupo {
  alcanceId: number
  codigo: string | null
  nombre: string
}

export interface GrupoFuente extends Grupo {
  fuenteId: number
  codigo: string | null
  nombre: string
  categoria: string | null
}

export interface GrupoActividadOperativa extends Grupo {
  actividadId: number | null
  nombre: string
  proceso: string | null
  sedeId: number | null
  sede: string | null
}

export interface GrupoCategoriaEmision extends Grupo {
  categoriaEmisionId: number | null
  codigo: string | null
  nombre: string
}

export interface PuntoEvolucion {
  periodoId: number
  periodo: string
  fechaInicio: string
  fechaFin: string
  estado: EstadoPeriodo
  calculoId: number | null
  fechaCalculo: string | null
  kgCo2e: string | null
  tCo2e: string | null
  lineas: number
  alcances: { alcanceId: number; codigo: string | null; nombre: string; tCo2e: string | null }[]
}

export interface FilaResultado {
  periodoId: number
  periodo: string
  calculoId: number
  sedeId: number | null
  sede: string | null
  alcanceId: number
  alcance: string
  alcanceCodigo: string | null
  fuenteId: number
  fuente: string
  actividadOperativaId: number | null
  actividadOperativa: string | null
  proceso: string | null
  categoriaEmisionId: number | null
  categoriaEmision: string | null
  lineas: number
  kgCo2e: string
  tCo2e: string
}

export interface TrazaCalculo {
  periodoId: number
  periodo: string
  calculoId: number
  fechaCalculo: string | null
  versionId: number | null
  numeroVersion: string | null
  metodologia: string | null
  versionMotor: string | null
}

export interface EstadisticasCarbono {
  organizacion: OrganizacionEstadisticas
  acceso: { tipo: TipoAcceso; sedeIds: number[] }
  unidad: { base: string; presentacion: string }
  indicadores: {
    totalKgCo2e: string | null
    totalTCo2e: string | null
    periodosConsultados: number
    periodosConResultados: number
    periodosSinCalculo: number
    periodosSinResultados: number
    lineasResultado: number
    intensidad: { valor: string; unidad: string } | null
    variacionUltimoPeriodoPct: number | null
  }
  evolucion: PuntoEvolucion[]
  porAlcance: GrupoAlcance[]
  porFuente: GrupoFuente[]
  porActividadOperativa: GrupoActividadOperativa[]
  porCategoriaEmision: GrupoCategoriaEmision[]
  tabla: FilaResultado[]
  trazabilidad: TrazaCalculo[]
}

/** Cadena de consulta: solo envía los filtros activos; las listas van separadas por comas. */
export function consultaEstadisticas(filtros: FiltrosEstadisticas): string {
  const parametros = new URLSearchParams({ organizacionId: String(filtros.organizacionId) })
  if (filtros.sedeId !== null) parametros.set('sedeId', String(filtros.sedeId))
  const listas: [string, number[]][] = [
    ['periodoIds', filtros.periodoIds],
    ['alcanceIds', filtros.alcanceIds],
    ['fuenteIds', filtros.fuenteIds],
    ['actividadOperativaIds', filtros.actividadOperativaIds],
    ['categoriaEmisionIds', filtros.categoriaEmisionIds],
  ]
  for (const [clave, ids] of listas) {
    if (ids.length) parametros.set(clave, [...ids].sort((a, b) => a - b).join(','))
  }
  return parametros.toString()
}

export async function listarOrganizacionesEstadisticas(): Promise<OrganizacionEstadisticas[]> {
  const respuesta = await api<{ data: { organizaciones: OrganizacionEstadisticas[] } }>(
    '/calculos-carbono/estadisticas/opciones',
  )
  return respuesta.data.organizaciones
}

/** Sede y periodos que recortan las opciones de alcance, fuente, actividad y categoría. */
export interface AmbitoOpciones {
  sedeId: number | null
  periodoIds: number[]
}

/** Cadena de consulta de `/opciones`: organización y, si existen, sede y periodos. */
export function consultaOpciones(organizacionId: number, ambito?: AmbitoOpciones): string {
  const parametros = new URLSearchParams({ organizacionId: String(organizacionId) })
  if (ambito?.sedeId != null) parametros.set('sedeId', String(ambito.sedeId))
  if (ambito?.periodoIds.length) {
    parametros.set('periodoIds', [...ambito.periodoIds].sort((a, b) => a - b).join(','))
  }
  return parametros.toString()
}

export async function obtenerOpcionesEstadisticas(
  organizacionId: number,
  ambito?: AmbitoOpciones,
): Promise<OpcionesEstadisticas> {
  const respuesta = await api<{ data: OpcionesEstadisticas }>(
    `/calculos-carbono/estadisticas/opciones?${consultaOpciones(organizacionId, ambito)}`,
  )
  return respuesta.data
}

export async function obtenerEstadisticasCarbono(filtros: FiltrosEstadisticas): Promise<EstadisticasCarbono> {
  const respuesta = await api<{ data: EstadisticasCarbono }>(
    `/calculos-carbono/estadisticas?${consultaEstadisticas(filtros)}`,
  )
  return respuesta.data
}
