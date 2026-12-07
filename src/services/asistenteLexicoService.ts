/**
 * Léxico del asistente — integración con el backend.
 *
 * Lectura para la guía (permiso `calculo_carbono.ver`):
 *   GET  /api/v1/asistente/lexico                              términos activos
 *   POST /api/v1/asistente/lexico/no-reconocidos               avisa un texto que no se entendió
 *
 * Administración (permisos `asistente_lexico.*`, solo administradores):
 *   GET   /asistente/lexico/opciones                           fuentes, entidades y confianzas válidas
 *   GET   /asistente/lexico/terminos                           listado paginado
 *   POST  /asistente/lexico/terminos                           alta
 *   PATCH /asistente/lexico/terminos/:id                       edición y cambio de estado
 *   POST  /asistente/lexico/importaciones                      CSV: previsualiza o aplica
 *   GET   /asistente/lexico/no-reconocidos                     textos por resolver
 *   POST  /asistente/lexico/no-reconocidos/:id/resolver        lo convierte en término
 *   POST  /asistente/lexico/no-reconocidos/:id/descartar       lo descarta
 *
 * La guía solo lee; si el backend no responde usa el léxico que viaja con la aplicación.
 */
import { api } from './api'

interface Envoltura<T> {
  data: T
}

interface Pagina<T> {
  data: T[]
  meta?: { total?: number; lastPage?: number; currentPage?: number }
}

export interface ResultadoPagina<T> {
  items: T[]
  total: number
  ultimaPagina: number
}

/** Forma compacta que lee el intérprete de la guía. */
export interface TerminoLexicoApi {
  termino: string
  fuenteId: string
  /** `null`: sirve para cualquier tipo de entidad. */
  entidades: string[] | null
  confianza: string
}

export async function listarLexico(): Promise<TerminoLexicoApi[]> {
  const respuesta = await api<Envoltura<TerminoLexicoApi[]>>('/asistente/lexico')
  return Array.isArray(respuesta.data) ? respuesta.data : []
}

/** Avisa al backend que la guía no entendió un texto. Nunca interrumpe a la persona. */
export async function reportarNoReconocido(texto: string, tipoEntidad: string): Promise<void> {
  try {
    await api('/asistente/lexico/no-reconocidos', {
      method: 'POST',
      body: JSON.stringify({ texto: texto.trim().slice(0, 2000), tipoEntidad }),
    })
  } catch {
    // Es un aviso opcional: si falla, la conversación sigue igual.
  }
}

export interface TerminoAdmin {
  id: number
  termino: string
  fuente: string
  entidades: string[] | null
  confianza: 'alta' | 'media'
  origen: 'SEMILLA' | 'IMPORTACION' | 'MANUAL'
  activo: boolean
}

export interface OpcionesLexico {
  fuentes: string[]
  entidades: string[]
  confianzas: string[]
}

export interface FormularioTermino {
  termino: string
  fuente: string
  /** Vacío: sirve para cualquier tipo de entidad. */
  entidades: string[]
  confianza: 'alta' | 'media'
}

export interface FiltroTerminos {
  pagina: number
  porPagina: number
  fuente?: string
  busqueda?: string
  incluirInactivos?: boolean
}

function aPagina<T>(respuesta: Pagina<T>): ResultadoPagina<T> {
  const items = Array.isArray(respuesta.data) ? respuesta.data : []
  return {
    items,
    total: respuesta.meta?.total ?? items.length,
    ultimaPagina: respuesta.meta?.lastPage ?? 1,
  }
}

export async function listarOpcionesLexico(): Promise<OpcionesLexico> {
  const respuesta = await api<Envoltura<OpcionesLexico>>('/asistente/lexico/opciones')
  return respuesta.data
}

export async function listarTerminos(filtro: FiltroTerminos): Promise<ResultadoPagina<TerminoAdmin>> {
  const consulta = new URLSearchParams({
    page: String(filtro.pagina),
    perPage: String(filtro.porPagina),
  })
  if (filtro.fuente) consulta.set('fuente', filtro.fuente)
  if (filtro.busqueda?.trim()) consulta.set('q', filtro.busqueda.trim())
  if (filtro.incluirInactivos) consulta.set('includeInactive', 'true')
  return aPagina(await api<Pagina<TerminoAdmin>>(`/asistente/lexico/terminos?${consulta}`))
}

function cuerpoTermino(datos: FormularioTermino) {
  return {
    termino: datos.termino.trim(),
    fuente: datos.fuente,
    entidades: datos.entidades.length > 0 ? datos.entidades : undefined,
    confianza: datos.confianza,
  }
}

export async function crearTermino(datos: FormularioTermino): Promise<TerminoAdmin> {
  const respuesta = await api<Envoltura<TerminoAdmin>>('/asistente/lexico/terminos', {
    method: 'POST',
    body: JSON.stringify(cuerpoTermino(datos)),
  })
  return respuesta.data
}

export async function actualizarTermino(id: number, datos: FormularioTermino): Promise<TerminoAdmin> {
  const respuesta = await api<Envoltura<TerminoAdmin>>(`/asistente/lexico/terminos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ ...cuerpoTermino(datos), entidades: datos.entidades.length > 0 ? datos.entidades : null }),
  })
  return respuesta.data
}

export async function cambiarEstadoTermino(id: number, activo: boolean): Promise<TerminoAdmin> {
  const respuesta = await api<Envoltura<TerminoAdmin>>(`/asistente/lexico/terminos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ active: activo }),
  })
  return respuesta.data
}

export interface FilaImportacionLexico {
  linea: number
  termino: string
  fuente: string
  entidades: string
  confianza: string
  accion: 'INSERTAR' | 'DUPLICADO' | 'RECHAZADO'
  mensaje: string | null
}

export interface ReporteImportacionLexico {
  aplicada: boolean
  totalFilas: number
  insertados: number
  porInsertar: number
  duplicados: number
  rechazados: number
  filas: FilaImportacionLexico[]
}

/** Sin `aplicar` solo previsualiza; con `aplicar` guarda las filas válidas. */
export async function importarLexicoCsv(
  csv: string,
  opciones: { aplicar: boolean; archivo?: string },
): Promise<ReporteImportacionLexico> {
  const respuesta = await api<Envoltura<ReporteImportacionLexico>>('/asistente/lexico/importaciones', {
    method: 'POST',
    body: JSON.stringify({ csv, aplicar: opciones.aplicar, archivo: opciones.archivo ?? null }),
  })
  return respuesta.data
}

export interface TextoNoReconocido {
  id: number
  texto: string
  tipoEntidad: string
  veces: number
  estado: 'PENDIENTE' | 'RESUELTO' | 'DESCARTADO'
  terminoId: number | null
}

export async function listarNoReconocidos(
  pagina: number,
  porPagina = 25,
): Promise<ResultadoPagina<TextoNoReconocido>> {
  const consulta = new URLSearchParams({ page: String(pagina), perPage: String(porPagina), estado: 'PENDIENTE' })
  return aPagina(await api<Pagina<TextoNoReconocido>>(`/asistente/lexico/no-reconocidos?${consulta}`))
}

export async function resolverNoReconocido(id: number, datos: FormularioTermino): Promise<void> {
  await api(`/asistente/lexico/no-reconocidos/${id}/resolver`, {
    method: 'POST',
    body: JSON.stringify(cuerpoTermino(datos)),
  })
}

export async function descartarNoReconocido(id: number): Promise<void> {
  await api(`/asistente/lexico/no-reconocidos/${id}/descartar`, { method: 'POST' })
}
