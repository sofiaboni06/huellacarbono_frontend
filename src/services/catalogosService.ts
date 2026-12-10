import { api } from './api'

export type EstadoCatalogo = 'activo' | 'inactivo'

export interface CatalogoSimple {
  id: string
  codigo: string
  nombre: string
  descripcion: string
  estado: EstadoCatalogo
}

export interface CatalogoFormulario {
  codigo: string
  nombre: string
  descripcion: string
  estado: EstadoCatalogo
}

interface CatalogoApi {
  id: number
  codigo: string
  nombre: string
  descripcion: string | null
  active: boolean
}

export interface Metodologia {
  id: string
  codigo: string
  nombre: string
  tipo: 'HIDRICA' | 'CARBONO'
  descripcion: string
  entidadFuente: string
  estado: EstadoCatalogo
  versionesActivas: number
}

export interface MetodologiaFormulario {
  codigo: string
  nombre: string
  tipo: 'HIDRICA' | 'CARBONO'
  descripcion: string
  entidadFuente: string
  estado: EstadoCatalogo
}

interface MetodologiaApi {
  id: number
  codigo: string
  nombre: string
  tipo: 'HIDRICA' | 'CARBONO'
  descripcion: string | null
  entidadFuente: string | null
  active: boolean
  versionesActivas: number
}

export type RequisitoCalculoProducto =
  | 'PENDIENTE_DEFINICION'
  | 'SIN_INTENSIDAD'
  | 'INTENSIDAD_OPCIONAL'
  | 'UNIDAD_FUNCIONAL_REQUERIDA'
  | 'UNIDADES_PRODUCIDAS_REQUERIDAS'
  | 'AMBOS_REQUERIDOS'

export interface VersionMetodologia {
  id: string
  metodologiaId: string
  numeroVersion: string
  descripcion: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
  /** Cita del documento oficial de la versión (backend: referencia_documental). */
  referenciaDocumental: string
  requisitosCalculoProducto: RequisitoCalculoProducto
}

export interface VersionFormulario {
  numeroVersion: string
  descripcion: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
  /** Opcional: si se omite, el backend conserva el valor guardado. */
  referenciaDocumental?: string
  requisitosCalculoProducto: RequisitoCalculoProducto
}

interface VersionApi {
  id: number
  metodologiaId: number
  numeroVersion: string
  descripcion: string | null
  fechaInicioVigencia: string
  fechaFinVigencia: string | null
  active: boolean
  referenciaDocumental?: string | null
  requisitosCalculoProducto?: RequisitoCalculoProducto
}

/** `undefined` deja el campo fuera del cuerpo; texto vacío lo borra (null). */
function referenciaCuerpo(valor: string | undefined) {
  if (valor === undefined) return undefined
  return valor.trim() || null
}

export interface OpcionReferencia {
  id: string
  codigo: string
  nombre: string
  simbolo?: string
  magnitud?: string
  categoria?: string | null
}

export interface FactorEmision {
  id: string
  versionId: string
  metodologiaId: string
  metodologiaNombre: string
  numeroVersion: string
  fuenteEmisionId: string
  fuenteEmisionNombre: string
  unidadEntradaId: string
  unidadEntradaSimbolo: string
  unidadSalidaId: string
  unidadSalidaSimbolo: string
  codigo: string
  nombre: string
  valor: string
  fuente: string
  region: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
}

export interface FactorFormulario {
  versionId: string
  fuenteEmisionId: string
  unidadEntradaId: string
  unidadSalidaId: string
  codigo: string
  nombre: string
  valor: string
  fuente: string
  region: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
}

interface FactorApi {
  id: number
  versionId: number
  metodologiaId: number | null
  metodologiaNombre: string | null
  numeroVersion: string | null
  fuenteEmisionId: number
  fuenteEmisionNombre: string | null
  unidadEntradaId: number
  unidadEntradaSimbolo: string | null
  unidadSalidaId: number
  unidadSalidaSimbolo: string | null
  codigo: string
  nombre: string
  valor: string
  fuente: string | null
  region: string | null
  fechaInicioVigencia: string
  fechaFinVigencia: string | null
  active: boolean
}

export interface ParametroHidrico {
  id: string
  versionId: string
  metodologiaId: string
  metodologiaNombre: string
  numeroVersion: string
  unidadId: string
  unidadSimbolo: string
  codigo: string
  nombre: string
  valor: string
  fuente: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
}

export interface ParametroFormulario {
  versionId: string
  unidadId: string
  codigo: string
  nombre: string
  valor: string
  fuente: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
}

interface ParametroApi {
  id: number
  versionId: number
  metodologiaId: number | null
  metodologiaNombre: string | null
  numeroVersion: string | null
  unidadId: number | null
  unidadSimbolo: string | null
  codigo: string
  nombre: string
  valor: string
  fuente: string | null
  fechaInicioVigencia: string
  fechaFinVigencia: string | null
  active: boolean
}

function estadoDe(activo: boolean): EstadoCatalogo {
  return activo ? 'activo' : 'inactivo'
}

function aCatalogo(item: CatalogoApi): CatalogoSimple {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    descripcion: item.descripcion?.trim() ?? '',
    estado: estadoDe(item.active),
  }
}

function cuerpoSimple(datos: CatalogoFormulario, incluirEstado: boolean) {
  const cuerpo: Record<string, unknown> = {
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    descripcion: datos.descripcion.trim() || null,
  }
  if (incluirEstado) cuerpo.active = datos.estado === 'activo'
  return cuerpo
}

export async function listarCatalogo(ruta: string): Promise<CatalogoSimple[]> {
  const respuesta = await api<{ data: CatalogoApi[] }>(`/${ruta}?includeInactive=true`)
  return respuesta.data.map(aCatalogo)
}

export async function crearCatalogo(ruta: string, datos: CatalogoFormulario): Promise<CatalogoSimple> {
  const respuesta = await api<{ data: CatalogoApi }>(`/${ruta}`, {
    method: 'POST',
    body: JSON.stringify(cuerpoSimple(datos, false)),
  })
  return aCatalogo(respuesta.data)
}

export async function actualizarCatalogo(
  ruta: string,
  id: string,
  datos: CatalogoFormulario,
): Promise<CatalogoSimple> {
  const respuesta = await api<{ data: CatalogoApi }>(`/${ruta}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cuerpoSimple(datos, true)),
  })
  return aCatalogo(respuesta.data)
}

function aMetodologia(item: MetodologiaApi): Metodologia {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    tipo: item.tipo,
    descripcion: item.descripcion?.trim() ?? '',
    entidadFuente: item.entidadFuente?.trim() ?? '',
    estado: estadoDe(item.active),
    versionesActivas: item.versionesActivas ?? 0,
  }
}

export async function listarMetodologias(): Promise<Metodologia[]> {
  const respuesta = await api<{ data: MetodologiaApi[] }>('/metodologias?includeInactive=true')
  return respuesta.data.map(aMetodologia)
}

export async function crearMetodologia(datos: MetodologiaFormulario): Promise<Metodologia> {
  const respuesta = await api<{ data: MetodologiaApi }>('/metodologias', {
    method: 'POST',
    body: JSON.stringify({
      codigo: datos.codigo.trim(),
      nombre: datos.nombre.trim(),
      tipo: datos.tipo,
      descripcion: datos.descripcion.trim() || null,
      entidadFuente: datos.entidadFuente.trim() || null,
    }),
  })
  return aMetodologia(respuesta.data)
}

export async function actualizarMetodologia(id: string, datos: MetodologiaFormulario): Promise<Metodologia> {
  const respuesta = await api<{ data: MetodologiaApi }>(`/metodologias/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      codigo: datos.codigo.trim(),
      nombre: datos.nombre.trim(),
      tipo: datos.tipo,
      descripcion: datos.descripcion.trim() || null,
      entidadFuente: datos.entidadFuente.trim() || null,
      active: datos.estado === 'activo',
    }),
  })
  return aMetodologia(respuesta.data)
}

function aVersion(item: VersionApi): VersionMetodologia {
  return {
    id: String(item.id),
    metodologiaId: String(item.metodologiaId),
    numeroVersion: item.numeroVersion,
    descripcion: item.descripcion?.trim() ?? '',
    fechaInicioVigencia: item.fechaInicioVigencia,
    fechaFinVigencia: item.fechaFinVigencia ?? '',
    estado: estadoDe(item.active),
    referenciaDocumental: item.referenciaDocumental?.trim() ?? '',
    requisitosCalculoProducto: item.requisitosCalculoProducto ?? 'PENDIENTE_DEFINICION',
  }
}

export async function listarVersiones(metodologiaId: string): Promise<VersionMetodologia[]> {
  const respuesta = await api<{ data: VersionApi[] }>(
    `/metodologias/${metodologiaId}/versiones?includeInactive=true`,
  )
  return respuesta.data.map(aVersion)
}

export async function crearVersion(metodologiaId: string, datos: VersionFormulario): Promise<VersionMetodologia> {
  const respuesta = await api<{ data: VersionApi }>(`/metodologias/${metodologiaId}/versiones`, {
    method: 'POST',
    body: JSON.stringify({
      numeroVersion: datos.numeroVersion.trim(),
      descripcion: datos.descripcion.trim() || null,
      fechaInicioVigencia: datos.fechaInicioVigencia,
      fechaFinVigencia: datos.fechaFinVigencia || null,
      referenciaDocumental: referenciaCuerpo(datos.referenciaDocumental),
      requisitosCalculoProducto: datos.requisitosCalculoProducto,
    }),
  })
  return aVersion(respuesta.data)
}

export async function actualizarVersion(
  metodologiaId: string,
  id: string,
  datos: VersionFormulario,
): Promise<VersionMetodologia> {
  const respuesta = await api<{ data: VersionApi }>(`/metodologias/${metodologiaId}/versiones/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      numeroVersion: datos.numeroVersion.trim(),
      descripcion: datos.descripcion.trim() || null,
      fechaInicioVigencia: datos.fechaInicioVigencia,
      fechaFinVigencia: datos.fechaFinVigencia || null,
      active: datos.estado === 'activo',
      referenciaDocumental: referenciaCuerpo(datos.referenciaDocumental),
      requisitosCalculoProducto: datos.requisitosCalculoProducto,
    }),
  })
  return aVersion(respuesta.data)
}

function aOpcion(item: {
  id: number
  codigo: string
  nombre: string
  simbolo?: string
  magnitud?: string
  categoria?: string | null
}): OpcionReferencia {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    simbolo: item.simbolo,
    magnitud: item.magnitud,
    categoria: item.categoria,
  }
}

export async function listarOpcionesFactor(): Promise<{ fuentes: OpcionReferencia[]; unidades: OpcionReferencia[] }> {
  const respuesta = await api<{
    data: {
      fuentes: { id: number; codigo: string; nombre: string; categoria: string | null }[]
      unidades: { id: number; codigo: string; nombre: string; simbolo: string; magnitud: string }[]
    }
  }>('/factores-emision/opciones')
  return {
    fuentes: respuesta.data.fuentes.map(aOpcion),
    unidades: respuesta.data.unidades.map(aOpcion),
  }
}

export async function listarOpcionesParametro(): Promise<OpcionReferencia[]> {
  const respuesta = await api<{
    data: { unidades: { id: number; codigo: string; nombre: string; simbolo: string; magnitud: string }[] }
  }>('/parametros-hidricos/opciones')
  return respuesta.data.unidades.map(aOpcion)
}

function aFactor(item: FactorApi): FactorEmision {
  return {
    id: String(item.id),
    versionId: String(item.versionId),
    metodologiaId: item.metodologiaId ? String(item.metodologiaId) : '',
    metodologiaNombre: item.metodologiaNombre ?? '',
    numeroVersion: item.numeroVersion ?? '',
    fuenteEmisionId: String(item.fuenteEmisionId),
    fuenteEmisionNombre: item.fuenteEmisionNombre ?? '',
    unidadEntradaId: String(item.unidadEntradaId),
    unidadEntradaSimbolo: item.unidadEntradaSimbolo ?? '',
    unidadSalidaId: String(item.unidadSalidaId),
    unidadSalidaSimbolo: item.unidadSalidaSimbolo ?? '',
    codigo: item.codigo,
    nombre: item.nombre,
    valor: item.valor,
    fuente: item.fuente?.trim() ?? '',
    region: item.region?.trim() ?? '',
    fechaInicioVigencia: item.fechaInicioVigencia,
    fechaFinVigencia: item.fechaFinVigencia ?? '',
    estado: estadoDe(item.active),
  }
}

function cuerpoFactor(datos: FactorFormulario, incluirEstado: boolean) {
  const cuerpo: Record<string, unknown> = {
    versionId: Number(datos.versionId),
    fuenteEmisionId: Number(datos.fuenteEmisionId),
    unidadEntradaId: Number(datos.unidadEntradaId),
    unidadSalidaId: Number(datos.unidadSalidaId),
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    valor: datos.valor.trim(),
    fuente: datos.fuente.trim() || null,
    region: datos.region.trim() || null,
    fechaInicioVigencia: datos.fechaInicioVigencia,
    fechaFinVigencia: datos.fechaFinVigencia || null,
  }
  if (incluirEstado) cuerpo.active = datos.estado === 'activo'
  return cuerpo
}

export async function listarFactores(): Promise<FactorEmision[]> {
  const respuesta = await api<{ data: FactorApi[] }>('/factores-emision?includeInactive=true')
  return respuesta.data.map(aFactor)
}

export async function listarFactoresDeFuente(fuenteId: string): Promise<FactorEmision[]> {
  const respuesta = await api<{ data: FactorApi[] }>(
    `/factores-emision?includeInactive=true&fuenteEmisionId=${fuenteId}`,
  )
  return respuesta.data.map(aFactor)
}

export async function crearFactor(datos: FactorFormulario): Promise<FactorEmision> {
  const respuesta = await api<{ data: FactorApi }>('/factores-emision', {
    method: 'POST',
    body: JSON.stringify(cuerpoFactor(datos, false)),
  })
  return aFactor(respuesta.data)
}

export async function actualizarFactor(id: string, datos: FactorFormulario): Promise<FactorEmision> {
  const respuesta = await api<{ data: FactorApi }>(`/factores-emision/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cuerpoFactor(datos, true)),
  })
  return aFactor(respuesta.data)
}

function aParametro(item: ParametroApi): ParametroHidrico {
  return {
    id: String(item.id),
    versionId: String(item.versionId),
    metodologiaId: item.metodologiaId ? String(item.metodologiaId) : '',
    metodologiaNombre: item.metodologiaNombre ?? '',
    numeroVersion: item.numeroVersion ?? '',
    unidadId: item.unidadId ? String(item.unidadId) : '',
    unidadSimbolo: item.unidadSimbolo ?? '',
    codigo: item.codigo,
    nombre: item.nombre,
    valor: item.valor,
    fuente: item.fuente?.trim() ?? '',
    fechaInicioVigencia: item.fechaInicioVigencia,
    fechaFinVigencia: item.fechaFinVigencia ?? '',
    estado: estadoDe(item.active),
  }
}

function cuerpoParametro(datos: ParametroFormulario, incluirEstado: boolean) {
  const cuerpo: Record<string, unknown> = {
    versionId: Number(datos.versionId),
    unidadId: datos.unidadId ? Number(datos.unidadId) : null,
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    valor: datos.valor.trim(),
    fuente: datos.fuente.trim() || null,
    fechaInicioVigencia: datos.fechaInicioVigencia,
    fechaFinVigencia: datos.fechaFinVigencia || null,
  }
  if (incluirEstado) cuerpo.active = datos.estado === 'activo'
  return cuerpo
}

export async function listarParametros(): Promise<ParametroHidrico[]> {
  const respuesta = await api<{ data: ParametroApi[] }>('/parametros-hidricos?includeInactive=true')
  return respuesta.data.map(aParametro)
}

export async function crearParametro(datos: ParametroFormulario): Promise<ParametroHidrico> {
  const respuesta = await api<{ data: ParametroApi }>('/parametros-hidricos', {
    method: 'POST',
    body: JSON.stringify(cuerpoParametro(datos, false)),
  })
  return aParametro(respuesta.data)
}

export async function actualizarParametro(id: string, datos: ParametroFormulario): Promise<ParametroHidrico> {
  const respuesta = await api<{ data: ParametroApi }>(`/parametros-hidricos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cuerpoParametro(datos, true)),
  })
  return aParametro(respuesta.data)
}

export interface CriterioCalidadCatalogo {
  id: string
  contaminanteId: string
  contaminanteNombre: string
  unidadId: string
  unidadSimbolo: string
  cuerpoReceptor: string
  concentracionMaxima: string
  concentracionNatural: string
  fuente: string
  fechaCriterio: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estado: EstadoCatalogo
}

export type CriterioCalidadFormulario = Omit<
  CriterioCalidadCatalogo,
  'id' | 'contaminanteNombre' | 'unidadSimbolo'
>

interface CriterioCalidadApi {
  id: number
  contaminanteHidricoId: number
  contaminanteNombre: string | null
  unidadConcentracionId: number
  unidadConcentracionSimbolo: string | null
  cuerpoReceptor: string
  concentracionMaxima: string
  concentracionNatural: string
  fuente: string
  fechaCriterio: string
  fechaInicioVigencia: string
  fechaFinVigencia: string | null
  active: boolean
}

function aCriterio(item: CriterioCalidadApi): CriterioCalidadCatalogo {
  return {
    id: String(item.id),
    contaminanteId: String(item.contaminanteHidricoId),
    contaminanteNombre: item.contaminanteNombre ?? '',
    unidadId: String(item.unidadConcentracionId),
    unidadSimbolo: item.unidadConcentracionSimbolo ?? '',
    cuerpoReceptor: item.cuerpoReceptor,
    concentracionMaxima: item.concentracionMaxima,
    concentracionNatural: item.concentracionNatural,
    fuente: item.fuente,
    fechaCriterio: item.fechaCriterio,
    fechaInicioVigencia: item.fechaInicioVigencia,
    fechaFinVigencia: item.fechaFinVigencia ?? '',
    estado: estadoDe(item.active),
  }
}

export async function listarCriteriosCalidad(): Promise<CriterioCalidadCatalogo[]> {
  const respuesta = await api<{ data: CriterioCalidadApi[] }>(
    '/criterios-calidad-hidricos?includeInactive=true',
  )
  return respuesta.data.map(aCriterio)
}

export async function opcionesCriteriosCalidad(): Promise<{
  contaminantes: { id: string; nombre: string }[]
  unidades: OpcionReferencia[]
}> {
  const respuesta = await api<{
    data: {
      contaminantes: { id: number; codigo: string; nombre: string }[]
      unidades: { id: number; codigo: string; nombre: string; simbolo: string }[]
    }
  }>('/criterios-calidad-hidricos/opciones')
  return {
    contaminantes: respuesta.data.contaminantes.map((c) => ({ id: String(c.id), nombre: c.nombre })),
    unidades: respuesta.data.unidades.map((u) => ({
      id: String(u.id),
      codigo: u.codigo,
      nombre: u.nombre,
      simbolo: u.simbolo,
    })),
  }
}

export async function guardarCriterioCalidad(
  datos: CriterioCalidadFormulario,
  id?: string,
): Promise<CriterioCalidadCatalogo> {
  const decimalTexto = (valor: string) => valor.trim().replace(',', '.')
  const cuerpo: Record<string, unknown> = {
    contaminanteHidricoId: Number(datos.contaminanteId),
    unidadConcentracionId: Number(datos.unidadId),
    cuerpoReceptor: datos.cuerpoReceptor.trim(),
    concentracionMaxima: decimalTexto(datos.concentracionMaxima),
    concentracionNatural: decimalTexto(datos.concentracionNatural) || '0',
    fuente: datos.fuente.trim(),
    fechaCriterio: datos.fechaCriterio,
    fechaInicioVigencia: datos.fechaInicioVigencia,
    fechaFinVigencia: datos.fechaFinVigencia || null,
  }
  if (id) cuerpo.active = datos.estado === 'activo'
  const respuesta = await api<{ data: CriterioCalidadApi }>(
    id ? `/criterios-calidad-hidricos/${id}` : '/criterios-calidad-hidricos',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(cuerpo) },
  )
  return aCriterio(respuesta.data)
}

export const CATEGORIAS_PRODUCTO_HIDRICO = [
  { valor: 'ALIMENTO', etiqueta: 'Alimento' },
  { valor: 'AGRICOLA', etiqueta: 'Agrícola' },
  { valor: 'MATERIA_PRIMA', etiqueta: 'Materia prima' },
  { valor: 'PROCESADO', etiqueta: 'Procesado' },
  { valor: 'EMPAQUE', etiqueta: 'Empaque' },
  { valor: 'INSUMO', etiqueta: 'Insumo' },
  { valor: 'OTRO', etiqueta: 'Otro' },
] as const

export type CategoriaProductoHidrico = (typeof CATEGORIAS_PRODUCTO_HIDRICO)[number]['valor']

export type EstadoAprobacionFactor = 'BORRADOR' | 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'

export interface ProductoHidricoCatalogo {
  id: string
  codigo: string
  nombre: string
  categoria: CategoriaProductoHidrico
  descripcion: string
  estado: EstadoCatalogo
}

export interface ProductoHidricoFormulario {
  codigo: string
  nombre: string
  categoria: CategoriaProductoHidrico
  descripcion: string
  estado: EstadoCatalogo
}

interface ProductoHidricoApi {
  id: number
  codigo: string
  nombre: string
  categoria: CategoriaProductoHidrico
  descripcion: string | null
  active: boolean
}

export interface FactorProductoCatalogo {
  id: string
  productoHidricoId: string
  unidadFuncionalId: string
  unidadFuncionalSimbolo: string
  unidadFactorId: string
  unidadFactorSimbolo: string
  factorVerde: string
  factorAzul: string
  factorGris: string
  factorTotal: string
  paisProduccion: string
  region: string
  sistemaProductivo: string
  anioReferencia: string
  fuenteBibliografica: string
  metodologia: string
  fechaInicioVigencia: string
  fechaFinVigencia: string
  estadoAprobacion: EstadoAprobacionFactor
  esReferenciaGlobal: boolean
  estado: EstadoCatalogo
}

export type FactorProductoFormulario = Omit<
  FactorProductoCatalogo,
  'id' | 'productoHidricoId' | 'unidadFuncionalSimbolo' | 'unidadFactorSimbolo'
>

interface FactorProductoApi {
  id: number
  productoHidricoId: number
  unidadFuncionalId: number
  unidadFuncionalSimbolo: string | null
  unidadFactorId: number
  unidadFactorSimbolo: string | null
  factorVerde: string | null
  factorAzul: string | null
  factorGris: string | null
  factorTotal: string | null
  paisProduccion: string | null
  region: string | null
  sistemaProductivo: string | null
  anioReferencia: number | null
  fuenteBibliografica: string
  metodologia: string | null
  fechaInicioVigencia: string
  fechaFinVigencia: string | null
  estadoAprobacion: EstadoAprobacionFactor
  esReferenciaGlobal: boolean
  active: boolean
}

function aProductoHidrico(item: ProductoHidricoApi): ProductoHidricoCatalogo {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    categoria: item.categoria,
    descripcion: item.descripcion?.trim() ?? '',
    estado: estadoDe(item.active),
  }
}

export async function listarProductosHidricos(): Promise<ProductoHidricoCatalogo[]> {
  const respuesta = await api<{ data: ProductoHidricoApi[] }>('/productos-hidricos?includeInactive=true')
  return respuesta.data.map(aProductoHidrico)
}

export async function guardarProductoHidrico(
  datos: ProductoHidricoFormulario,
  id?: string,
): Promise<ProductoHidricoCatalogo> {
  const cuerpo: Record<string, unknown> = {
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    categoria: datos.categoria,
    descripcion: datos.descripcion.trim() || null,
  }
  if (id) cuerpo.estado = datos.estado === 'activo'
  const respuesta = await api<{ data: ProductoHidricoApi }>(
    id ? `/productos-hidricos/${id}` : '/productos-hidricos',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(cuerpo) },
  )
  return aProductoHidrico(respuesta.data)
}

function aFactorProducto(item: FactorProductoApi): FactorProductoCatalogo {
  return {
    id: String(item.id),
    productoHidricoId: String(item.productoHidricoId),
    unidadFuncionalId: String(item.unidadFuncionalId),
    unidadFuncionalSimbolo: item.unidadFuncionalSimbolo ?? '',
    unidadFactorId: String(item.unidadFactorId),
    unidadFactorSimbolo: item.unidadFactorSimbolo ?? '',
    factorVerde: item.factorVerde ?? '',
    factorAzul: item.factorAzul ?? '',
    factorGris: item.factorGris ?? '',
    factorTotal: item.factorTotal ?? '',
    paisProduccion: item.paisProduccion ?? '',
    region: item.region ?? '',
    sistemaProductivo: item.sistemaProductivo ?? '',
    anioReferencia: item.anioReferencia == null ? '' : String(item.anioReferencia),
    fuenteBibliografica: item.fuenteBibliografica,
    metodologia: item.metodologia ?? '',
    fechaInicioVigencia: item.fechaInicioVigencia,
    fechaFinVigencia: item.fechaFinVigencia ?? '',
    estadoAprobacion: item.estadoAprobacion,
    esReferenciaGlobal: item.esReferenciaGlobal,
    estado: estadoDe(item.active),
  }
}

/** Vacío significa "no disponible" (null), nunca cero. */
function factorCuerpo(valor: string) {
  const limpio = valor.trim().replace(',', '.')
  return limpio || null
}

export async function listarFactoresProducto(productoId: string): Promise<FactorProductoCatalogo[]> {
  const respuesta = await api<{ data: FactorProductoApi[] }>(
    `/factores-hidricos-productos?includeInactive=true&productoHidricoId=${productoId}`,
  )
  return respuesta.data.map(aFactorProducto)
}

export async function listarUnidadesFactorProducto(): Promise<OpcionReferencia[]> {
  const respuesta = await api<{
    data: { unidades: { id: number; codigo: string; nombre: string; simbolo: string; magnitud: string }[] }
  }>('/factores-hidricos-productos/opciones')
  return respuesta.data.unidades.map(aOpcion)
}

export async function guardarFactorProducto(
  productoId: string,
  datos: FactorProductoFormulario,
  id?: string,
): Promise<FactorProductoCatalogo> {
  const cuerpo: Record<string, unknown> = {
    unidadFuncionalId: Number(datos.unidadFuncionalId),
    unidadFactorId: Number(datos.unidadFactorId),
    factorVerde: factorCuerpo(datos.factorVerde),
    factorAzul: factorCuerpo(datos.factorAzul),
    factorGris: factorCuerpo(datos.factorGris),
    factorTotal: factorCuerpo(datos.factorTotal),
    paisProduccion: datos.paisProduccion.trim() || null,
    region: datos.region.trim() || null,
    sistemaProductivo: datos.sistemaProductivo.trim() || null,
    anioReferencia: datos.anioReferencia.trim() ? Number(datos.anioReferencia) : null,
    fuenteBibliografica: datos.fuenteBibliografica.trim(),
    metodologia: datos.metodologia.trim() || null,
    fechaInicioVigencia: datos.fechaInicioVigencia,
    fechaFinVigencia: datos.fechaFinVigencia || null,
    estadoAprobacion: datos.estadoAprobacion,
    esReferenciaGlobal: datos.esReferenciaGlobal,
  }
  if (id) cuerpo.estado = datos.estado === 'activo'
  else cuerpo.productoHidricoId = Number(productoId)
  const respuesta = await api<{ data: FactorProductoApi }>(
    id ? `/factores-hidricos-productos/${id}` : '/factores-hidricos-productos',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(cuerpo) },
  )
  return aFactorProducto(respuesta.data)
}

export interface ActividadEmisionCatalogo {
  id: string
  codigo: string
  nombre: string
  alcanceId: string
  alcanceCodigo: string
  alcanceNombre: string
  estado: EstadoCatalogo
}

export interface SubcategoriaEmisionCatalogo {
  id: string
  codigo: string
  nombre: string
  actividadEmisionId: string
  actividadCodigo: string
  actividadNombre: string
  alcanceId: string
  alcanceNombre: string
  estado: EstadoCatalogo
}

export interface FuenteEmisionCatalogo {
  id: string
  codigo: string
  nombre: string
  descripcion: string
  actividadId: string
  actividadCodigo: string
  actividadNombre: string
  alcanceId: string
  alcanceNombre: string
  subcategoriaId: string
  subcategoriaCodigo: string
  subcategoriaNombre: string
  estado: EstadoCatalogo
}

interface ActividadEmisionApi {
  id: number
  codigo: string
  nombre: string
  alcanceId: number
  alcanceCodigo: string
  alcanceNombre: string
  active: boolean
}

interface SubcategoriaEmisionApi {
  id: number
  codigo: string
  nombre: string
  actividadEmisionId: number
  actividadCodigo: string
  actividadNombre: string
  alcanceId: number | null
  alcanceNombre: string
  active: boolean
}

interface FuenteEmisionApi {
  id: number
  codigo: string
  nombre: string
  descripcion: string
  actividadId: number | null
  actividadCodigo: string
  actividadNombre: string
  alcanceId: number | null
  alcanceNombre: string
  subcategoriaId: number | null
  subcategoriaCodigo: string
  subcategoriaNombre: string
  active: boolean
}

function aActividadEmision(item: ActividadEmisionApi): ActividadEmisionCatalogo {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    alcanceId: String(item.alcanceId),
    alcanceCodigo: item.alcanceCodigo,
    alcanceNombre: item.alcanceNombre,
    estado: estadoDe(item.active),
  }
}

function aSubcategoriaEmision(item: SubcategoriaEmisionApi): SubcategoriaEmisionCatalogo {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    actividadEmisionId: String(item.actividadEmisionId),
    actividadCodigo: item.actividadCodigo,
    actividadNombre: item.actividadNombre,
    alcanceId: item.alcanceId ? String(item.alcanceId) : '',
    alcanceNombre: item.alcanceNombre,
    estado: estadoDe(item.active),
  }
}

function aFuenteEmision(item: FuenteEmisionApi): FuenteEmisionCatalogo {
  return {
    id: String(item.id),
    codigo: item.codigo,
    nombre: item.nombre,
    descripcion: item.descripcion ?? '',
    actividadId: item.actividadId ? String(item.actividadId) : '',
    actividadCodigo: item.actividadCodigo,
    actividadNombre: item.actividadNombre,
    alcanceId: item.alcanceId ? String(item.alcanceId) : '',
    alcanceNombre: item.alcanceNombre,
    subcategoriaId: item.subcategoriaId ? String(item.subcategoriaId) : '',
    subcategoriaCodigo: item.subcategoriaCodigo,
    subcategoriaNombre: item.subcategoriaNombre,
    estado: estadoDe(item.active),
  }
}

function filasDe<T>(respuesta: T[] | { data: T[] }) {
  return Array.isArray(respuesta) ? respuesta : respuesta.data
}

function datoDe<T extends { id: number }>(respuesta: T | { data: T }) {
  return 'data' in respuesta ? respuesta.data : respuesta
}

export async function listarActividadesEmision() {
  const respuesta = await api<ActividadEmisionApi[] | { data: ActividadEmisionApi[] }>(
    '/actividades-emision?includeInactive=true',
  )
  return filasDe(respuesta).map(aActividadEmision)
}

export async function guardarActividadEmision(
  datos: { alcanceId: string; codigo: string; nombre: string; estado: EstadoCatalogo },
  id?: string,
) {
  const cuerpo = {
    alcanceId: Number(datos.alcanceId),
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    ...(id ? { active: datos.estado === 'activo' } : {}),
  }
  const respuesta = await api<ActividadEmisionApi | { data: ActividadEmisionApi }>(
    id ? `/actividades-emision/${id}` : '/actividades-emision',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(cuerpo) },
  )
  return aActividadEmision(datoDe(respuesta))
}

export async function listarSubcategoriasEmision() {
  const respuesta = await api<SubcategoriaEmisionApi[] | { data: SubcategoriaEmisionApi[] }>(
    '/subcategorias-emision?includeInactive=true',
  )
  return filasDe(respuesta).map(aSubcategoriaEmision)
}

export async function guardarSubcategoriaEmision(
  datos: { actividadEmisionId: string; codigo: string; nombre: string; estado: EstadoCatalogo },
  id?: string,
) {
  const cuerpo = {
    actividadEmisionId: Number(datos.actividadEmisionId),
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    ...(id ? { active: datos.estado === 'activo' } : {}),
  }
  const respuesta = await api<SubcategoriaEmisionApi | { data: SubcategoriaEmisionApi }>(
    id ? `/subcategorias-emision/${id}` : '/subcategorias-emision',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(cuerpo) },
  )
  return aSubcategoriaEmision(datoDe(respuesta))
}

export async function listarFuentesEmision() {
  const respuesta = await api<FuenteEmisionApi[] | { data: FuenteEmisionApi[] }>(
    '/fuentes-emision?includeInactive=true',
  )
  return filasDe(respuesta).map(aFuenteEmision)
}

export async function guardarFuenteEmision(
  datos: {
    actividadId: string
    subcategoriaId: string
    codigo: string
    nombre: string
    descripcion: string
    estado: EstadoCatalogo
  },
  id?: string,
) {
  const cuerpo = {
    actividadEmisionId: Number(datos.actividadId),
    subcategoriaEmisionId: datos.subcategoriaId ? Number(datos.subcategoriaId) : null,
    codigo: datos.codigo.trim(),
    nombre: datos.nombre.trim(),
    descripcion: datos.descripcion.trim() || null,
    ...(id ? { active: datos.estado === 'activo' } : {}),
  }
  const respuesta = await api<FuenteEmisionApi | { data: FuenteEmisionApi }>(
    id ? `/fuentes-emision/${id}` : '/fuentes-emision',
    { method: id ? 'PATCH' : 'POST', body: JSON.stringify(cuerpo) },
  )
  return aFuenteEmision(datoDe(respuesta))
}
