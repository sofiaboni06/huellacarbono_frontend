import { api } from './api'

export type TendenciaHidrica = 'SUBIO' | 'BAJO' | 'IGUAL'
export type EstadoMetaHidrica =
  | 'SIN_LINEA_BASE'
  | 'EN_CURSO'
  | 'EN_RIESGO'
  | 'CUMPLIDA'
  | 'NO_CUMPLIDA'
  | 'SIN_CALCULO'
export type NivelAlertaHidrica = 'exito' | 'info' | 'advertencia' | 'peligro'

export interface PuntoHistoricoHidrico {
  periodoId: number
  periodoNombre: string
  fechaInicio: string
  fechaFin: string
  cerrado: boolean
  calculoId: number | null
  fechaCalculo: string | null
  totalHuella: number | null
  totalVerde: number | null
  totalAzul: number | null
  totalGris: number | null
  totalIndirecto: number | null
  variacion: {
    periodoAnteriorNombre: string
    totalAnterior: number
    diferencia: number
    porcentaje: number | null
    tendencia: TendenciaHidrica
  } | null
  meta: {
    id: number
    porcentajeReduccion: number
    lineaBase: number | null
    objetivo: number | null
    estado: EstadoMetaHidrica
    observacion: string | null
  } | null
}

export interface SerieSedeHidrica {
  sedeId: number
  sedeNombre: string
  puntos: PuntoHistoricoHidrico[]
}

export interface AlertaHidrica {
  nivel: NivelAlertaHidrica
  tipo: 'VARIACION' | 'META'
  sedeId: number
  sedeNombre: string
  periodoId: number
  periodoNombre: string
  mensaje: string
}

export interface SeguimientoHidrico {
  series: SerieSedeHidrica[]
  alertas: AlertaHidrica[]
}

export interface MetaHidrica {
  id: number
  sedeId: number
  sedeNombre: string | null
  periodoId: number
  periodoNombre: string | null
  periodoFin: string | null
  porcentajeReduccion: number
  observacion: string | null
  active: boolean
}

export const ETIQUETA_ESTADO_META: Record<EstadoMetaHidrica, string> = {
  SIN_LINEA_BASE: 'Sin línea base',
  EN_CURSO: 'En curso',
  EN_RIESGO: 'En riesgo',
  CUMPLIDA: 'Cumplida',
  NO_CUMPLIDA: 'No cumplida',
  SIN_CALCULO: 'Sin cálculo',
}

function consulta(organizacionId: string, sedeId?: string) {
  const qs = new URLSearchParams({ organizacionId })
  if (sedeId) qs.set('sedeId', sedeId)
  return qs.toString()
}

export async function obtenerSeguimientoHidrico(
  organizacionId: string,
  sedeId?: string,
): Promise<SeguimientoHidrico> {
  const respuesta = await api<{ data: SeguimientoHidrico }>(
    `/seguimiento-hidrico?${consulta(organizacionId, sedeId)}`,
  )
  return respuesta.data
}

export async function listarMetasHidricas(organizacionId: string, sedeId?: string): Promise<MetaHidrica[]> {
  const respuesta = await api<{ data: MetaHidrica[] }>(
    `/seguimiento-hidrico/metas?${consulta(organizacionId, sedeId)}`,
  )
  return respuesta.data
}

export async function crearMetaHidrica(datos: {
  sedeId: string
  periodoId: string
  porcentajeReduccion: number
  observacion?: string
}): Promise<MetaHidrica> {
  const respuesta = await api<{ data: MetaHidrica }>('/seguimiento-hidrico/metas', {
    method: 'POST',
    body: JSON.stringify({
      sedeId: Number(datos.sedeId),
      periodoId: Number(datos.periodoId),
      porcentajeReduccion: datos.porcentajeReduccion,
      observacion: datos.observacion?.trim() || null,
    }),
  })
  return respuesta.data
}

export async function actualizarMetaHidrica(
  id: number,
  datos: { porcentajeReduccion?: number; observacion?: string | null; active?: boolean },
): Promise<MetaHidrica> {
  const respuesta = await api<{ data: MetaHidrica }>(`/seguimiento-hidrico/metas/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(datos),
  })
  return respuesta.data
}
