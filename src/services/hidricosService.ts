import { api, ErrorApi } from './api'
import { listarOrganizaciones } from './organizacionesService'
import type { Organizacion } from './organizacionesService'
import type {
  FactorProductoHidrico,
  ProductoCatalogoHidrico,
  RegistroAzul,
  RegistroDatoHidrico,
  RegistroGris,
  RegistroProducto,
  RegistroVerde,
} from '../types/hidricos'
import type {
  ActividadHidrica,
  CalculoHidrico,
  ContaminanteHidrico,
  CriterioCalidadOpcion,
  OpcionesDatosHidricos,
  PeriodoHidrico,
  ResultadoHidricoLinea,
  SedeHidrica,
  UnidadHidrica,
  VersionHidrica,
} from '../types/hidricosCalculo'

/* -------------------------------------------------------------------------- */
/* Cálculo                                                                    */
/* -------------------------------------------------------------------------- */

interface PeriodoApi {
  id: number
  nombre: string
  fechaInicio: string | null
  fechaFin: string | null
  estado: string
}

interface SedeApi {
  id: number
  nombre: string
  codigo: string | null
}

interface VersionApi {
  id: number
  numeroVersion: string
  metodologiaId: number
  metodologiaNombre: string | null
  fechaInicioVigencia: string | null
  fechaFinVigencia: string | null
}

interface ResultadoApi {
  id: number
  modalidad: string
  componenteCodigo: string | null
  componenteNombre: string | null
  actividadNombre: string | null
  productoNombre: string | null
  valor: string
  unidadSimbolo: string | null
  formula: string | null
  fuenteMetodologica: string | null
}

interface CalculoApi {
  id: number
  organizacionId: number
  organizacionNombre: string | null
  sedeId: number | null
  sedeNombre: string | null
  ambito: string
  periodoId: number
  periodoNombre: string | null
  versionId: number
  metodologiaNombre: string | null
  numeroVersion: string | null
  estado: string
  unidadResultadoSimbolo: string | null
  versionMotor: string | null
  totalHuella: string | null
  totalConsumoFisico: string | null
  totalVerde: string | null
  totalAzul: string | null
  totalGris: string | null
  totalIndirecto: string | null
  porcentajeVerde: number | null
  porcentajeAzul: number | null
  observacion: string | null
  fechaCalculo: string | null
  resultados?: ResultadoApi[]
}

function aLinea(item: ResultadoApi): ResultadoHidricoLinea {
  return {
    id: String(item.id),
    modalidad: item.modalidad,
    componenteCodigo: item.componenteCodigo,
    componenteNombre: item.componenteNombre,
    actividadNombre: item.actividadNombre,
    productoNombre: item.productoNombre,
    valor: item.valor,
    unidadSimbolo: item.unidadSimbolo,
    formula: item.formula,
    fuenteMetodologica: item.fuenteMetodologica,
  }
}

function aCalculo(item: CalculoApi): CalculoHidrico {
  return {
    id: String(item.id),
    organizacionId: String(item.organizacionId),
    organizacionNombre: item.organizacionNombre ?? '',
    sedeId: item.sedeId == null ? null : String(item.sedeId),
    sedeNombre: item.sedeNombre,
    ambito: item.ambito,
    periodoId: String(item.periodoId),
    periodoNombre: item.periodoNombre ?? '',
    versionId: String(item.versionId),
    metodologiaNombre: item.metodologiaNombre ?? '',
    numeroVersion: item.numeroVersion ?? '',
    estado: item.estado,
    unidadResultadoSimbolo: item.unidadResultadoSimbolo,
    versionMotor: item.versionMotor,
    totalHuella: item.totalHuella,
    totalConsumoFisico: item.totalConsumoFisico,
    totalVerde: item.totalVerde,
    totalAzul: item.totalAzul,
    totalGris: item.totalGris,
    totalIndirecto: item.totalIndirecto,
    porcentajeVerde: item.porcentajeVerde,
    porcentajeAzul: item.porcentajeAzul,
    observacion: item.observacion,
    fechaCalculo: item.fechaCalculo,
    resultados: (item.resultados ?? []).map(aLinea),
  }
}

export async function listarOrganizacionesHidricas(): Promise<Organizacion[]> {
  const organizaciones = await listarOrganizaciones()
  return organizaciones.filter((item) => item.estado === 'activo')
}

export async function opcionesCalculoHidrico(organizacionId: string): Promise<{
  periodos: PeriodoHidrico[]
  sedes: SedeHidrica[]
  versiones: VersionHidrica[]
}> {
  const respuesta = await api<{
    data: { periodos: PeriodoApi[]; sedes: SedeApi[]; versiones: VersionApi[] }
  }>(`/calculos-hidricos/opciones?organizacionId=${organizacionId}`)

  return {
    periodos: respuesta.data.periodos.map((item) => ({
      id: String(item.id),
      nombre: item.nombre,
      fechaInicio: item.fechaInicio ?? '',
      fechaFin: item.fechaFin ?? '',
      estado: item.estado,
    })),
    sedes: respuesta.data.sedes.map((item) => ({
      id: String(item.id),
      nombre: item.nombre,
      codigo: item.codigo ?? '',
    })),
    versiones: respuesta.data.versiones.map((item) => ({
      id: String(item.id),
      numeroVersion: item.numeroVersion,
      metodologiaId: String(item.metodologiaId),
      metodologiaNombre: item.metodologiaNombre ?? '',
      fechaInicioVigencia: item.fechaInicioVigencia,
      fechaFinVigencia: item.fechaFinVigencia,
    })),
  }
}

export async function calcularHidrico(datos: {
  organizacionId: string
  periodoId: string
  versionId: string
  sedeId?: string
  ambito?: 'SEDE' | 'ORGANIZACION'
  observacion?: string
  /** Si se envían, el motor solo usa estos datos (evita duplicados viejos del periodo). */
  datoHidricoIds?: string[]
  datoHidricoProductoIds?: string[]
}): Promise<CalculoHidrico> {
  const respuesta = await api<{ data: CalculoApi }>('/calculos-hidricos', {
    method: 'POST',
    body: JSON.stringify({
      organizacionId: Number(datos.organizacionId),
      periodoId: Number(datos.periodoId),
      versionId: Number(datos.versionId),
      sedeId: datos.sedeId ? Number(datos.sedeId) : null,
      ambito: datos.ambito ?? (datos.sedeId ? 'SEDE' : 'ORGANIZACION'),
      observacion: datos.observacion?.trim() || null,
      // Array presente (aunque vacío) = acotar selección. Omitido = todo el periodo.
      ...(Array.isArray(datos.datoHidricoIds)
        ? { datoHidricoIds: datos.datoHidricoIds.map(Number).filter((id) => id > 0) }
        : {}),
      ...(Array.isArray(datos.datoHidricoProductoIds)
        ? {
            datoHidricoProductoIds: datos.datoHidricoProductoIds
              .map(Number)
              .filter((id) => id > 0),
          }
        : {}),
    }),
  })
  return aCalculo(respuesta.data)
}

export async function obtenerCalculoHidrico(id: string): Promise<CalculoHidrico> {
  const respuesta = await api<{ data: CalculoApi }>(`/calculos-hidricos/${id}`)
  return aCalculo(respuesta.data)
}

export async function listarCalculosHidricos(organizacionId?: string): Promise<CalculoHidrico[]> {
  const consulta = organizacionId ? `?organizacionId=${organizacionId}` : ''
  const respuesta = await api<{ data: CalculoApi[] }>(`/calculos-hidricos${consulta}`)
  return respuesta.data.map(aCalculo)
}

/* -------------------------------------------------------------------------- */
/* Captura / catálogos                                                        */
/* -------------------------------------------------------------------------- */

export async function opcionesDatosHidricos(
  organizacionId: string,
  sedeId?: string,
): Promise<OpcionesDatosHidricos> {
  const qs = new URLSearchParams({ organizacionId })
  if (sedeId) qs.set('sedeId', sedeId)
  const respuesta = await api<{
    data: {
      periodos: PeriodoApi[]
      actividades: {
        id: number
        nombre: string
        procesoId: number
        sedeId: number | null
        sedeNombre: string | null
      }[]
      unidades: {
        id: number
        codigo: string
        simbolo: string
        nombre: string
        magnitud: string
      }[]
      contaminantes: { id: number; codigo: string; nombre: string }[]
      componentes: { id: number; codigo: string; nombre: string }[]
      criteriosCalidad?: {
        id: number
        contaminanteHidricoId: number
        cuerpoReceptor: string
        concentracionMaxima: string
        concentracionNatural: string
        unidadConcentracionSimbolo: string | null
        fuente: string
        fechaCriterio: string | null
      }[]
    }
  }>(`/datos-hidricos/opciones?${qs.toString()}`)

  return {
    periodos: respuesta.data.periodos.map((item) => ({
      id: String(item.id),
      nombre: item.nombre,
      fechaInicio: item.fechaInicio ?? '',
      fechaFin: item.fechaFin ?? '',
      estado: item.estado,
    })),
    actividades: respuesta.data.actividades.map(
      (item): ActividadHidrica => ({
        id: String(item.id),
        nombre: item.nombre,
        procesoId: String(item.procesoId),
        sedeId: item.sedeId == null ? null : String(item.sedeId),
        sedeNombre: item.sedeNombre,
      }),
    ),
    unidades: respuesta.data.unidades.map(
      (item): UnidadHidrica => ({
        id: String(item.id),
        codigo: item.codigo,
        simbolo: item.simbolo,
        nombre: item.nombre,
        magnitud: item.magnitud,
      }),
    ),
    contaminantes: respuesta.data.contaminantes.map(
      (item): ContaminanteHidrico => ({
        id: String(item.id),
        codigo: item.codigo,
        nombre: item.nombre,
      }),
    ),
    componentes: respuesta.data.componentes.map((item) => ({
      id: String(item.id),
      codigo: item.codigo,
      nombre: item.nombre,
    })),
    criteriosCalidad: (respuesta.data.criteriosCalidad ?? []).map(
      (item): CriterioCalidadOpcion => ({
        id: String(item.id),
        contaminanteId: String(item.contaminanteHidricoId),
        cuerpoReceptor: item.cuerpoReceptor,
        concentracionMaxima: Number(item.concentracionMaxima),
        concentracionNatural: Number(item.concentracionNatural),
        unidadSimbolo: item.unidadConcentracionSimbolo,
        fuente: item.fuente,
        fechaCriterio: item.fechaCriterio,
      }),
    ),
  }
}

function decimal(valor: number): string {
  if (!Number.isFinite(valor)) throw new Error('Valor numérico inválido')
  return String(valor)
}

function unidadPorSimbolo(unidades: UnidadHidrica[], simbolo: string): UnidadHidrica {
  const aliases = new Set([simbolo, simbolo.replace('µ', 'u'), simbolo.replace('u', 'µ')])
  const encontrada = unidades.find((u) => aliases.has(u.simbolo))
  if (!encontrada) {
    throw new Error(`No hay unidad activa con símbolo ${simbolo} en el catálogo`)
  }
  return encontrada
}

function resolverActividad(
  actividades: ActividadHidrica[],
  actividadIdPreferida: string | null,
  nombreLibre?: string,
): ActividadHidrica {
  if (actividadIdPreferida) {
    const porId = actividades.find((a) => a.id === actividadIdPreferida)
    if (porId) return porId
  }
  if (nombreLibre?.trim()) {
    const buscado = nombreLibre.trim().toLowerCase()
    const porNombre = actividades.find((a) => a.nombre.toLowerCase() === buscado)
    if (porNombre) return porNombre
  }
  if (actividades.length === 1) return actividades[0]
  throw new Error(
    'Selecciona una actividad del proceso o escribe el nombre exacto de una actividad existente',
  )
}

function contaminantePorNombre(
  contaminantes: ContaminanteHidrico[],
  nombre: string,
): ContaminanteHidrico {
  const buscado = nombre.trim().toLowerCase()
  const exacto = contaminantes.find((c) => c.nombre.toLowerCase() === buscado)
  if (exacto) return exacto
  const parcial = contaminantes.find(
    (c) =>
      c.nombre.toLowerCase().includes(buscado) ||
      buscado.includes(c.nombre.toLowerCase()) ||
      c.codigo.toLowerCase() === buscado,
  )
  if (parcial) return parcial
  throw new Error(
    `El contaminante "${nombre}" no está en el catálogo. Usa uno de: ${contaminantes
      .map((c) => c.nombre)
      .slice(0, 8)
      .join(', ')}`,
  )
}

function componenteId(
  opciones: OpcionesDatosHidricos,
  codigo: 'VERDE' | 'AZUL' | 'GRIS',
): number | null {
  const item = opciones.componentes.find((c) => c.codigo === codigo)
  return item ? Number(item.id) : null
}

export type ContextoPersistenciaHidrica = {
  organizacionId: string
  periodoId: string
  sedeId: string
  actividadId: string | null
  opciones: OpcionesDatosHidricos
}

async function crearDatoHidrico(payload: Record<string, unknown>): Promise<{ id: number }> {
  const respuesta = await api<{ data: { id: number } }>('/datos-hidricos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return respuesta.data
}

async function actualizarDatoHidrico(
  id: string,
  payload: Record<string, unknown>,
): Promise<{ id: number }> {
  const respuesta = await api<{ data: { id: number } }>(`/datos-hidricos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
  return respuesta.data
}

export async function subirSoporteDatoHidrico(id: string, archivo: File): Promise<void> {
  const form = new FormData()
  form.append('archivo', archivo)
  await api(`/datos-hidricos/${id}/soporte`, { method: 'POST', body: form })
}

async function persistirVerde(
  registro: RegistroVerde,
  ctx: ContextoPersistenciaHidrica,
  idServidor?: string,
): Promise<string> {
  const actividad = resolverActividad(ctx.opciones.actividades, ctx.actividadId)
  const unidadArea = unidadPorSimbolo(ctx.opciones.unidades, registro.unidadArea)
  const unidadRendimiento = registro.unidadRendimiento
    ? unidadPorSimbolo(ctx.opciones.unidades, registro.unidadRendimiento)
    : null
  const payload = {
    actividadId: Number(actividad.id),
    periodoId: Number(ctx.periodoId),
    tipoRegistro: 'CULTIVO',
    componenteHidricoId: componenteId(ctx.opciones, 'VERDE'),
    unidadId: Number(unidadArea.id),
    cantidad: decimal(registro.areaCultivada),
    observacion: registro.cicloProductivo
      ? `Ciclo productivo: ${registro.cicloProductivo}`
      : null,
    detalleCultivo: {
      cultivo: registro.cultivo,
      areaCultivada: decimal(registro.areaCultivada),
      unidadAreaId: Number(unidadArea.id),
      et0: decimal(registro.et0),
      coeficienteCultivo: decimal(registro.kc),
      precipitacionEfectiva: decimal(registro.precipitacionEfectiva),
      etVerde: decimal(registro.evapotranspiracionVerde),
      rendimiento:
        registro.rendimiento == null ? null : decimal(registro.rendimiento),
      unidadRendimientoId: unidadRendimiento ? Number(unidadRendimiento.id) : null,
      observacion: registro.cicloProductivo || null,
    },
  }
  const guardado = idServidor
    ? await actualizarDatoHidrico(idServidor, payload)
    : await crearDatoHidrico(payload)
  return String(guardado.id)
}

async function persistirAzul(
  registro: RegistroAzul,
  ctx: ContextoPersistenciaHidrica,
  idServidor?: string,
): Promise<string> {
  const actividad = resolverActividad(
    ctx.opciones.actividades,
    ctx.actividadId,
    registro.actividad,
  )
  const unidad = unidadPorSimbolo(ctx.opciones.unidades, registro.unidadVolumen)
  const payload = {
    actividadId: Number(actividad.id),
    periodoId: Number(ctx.periodoId),
    tipoRegistro: 'BALANCE',
    componenteHidricoId: componenteId(ctx.opciones, 'AZUL'),
    unidadId: Number(unidad.id),
    cantidad: decimal(registro.volumenCaptado),
    fechaDato: registro.fecha || null,
    observacion: registro.origenAgua ? `Origen del agua: ${registro.origenAgua}` : null,
    detalleBalance: {
      cantidadCaptada: decimal(registro.volumenCaptado),
      cantidadEvaporada: decimal(registro.evaporacion),
      cantidadIncorporada: decimal(registro.cantidadIncorporada),
      cantidadRetornada: decimal(registro.volumenRetornado),
      unidadVolumenId: Number(unidad.id),
      cuencaOrigen: registro.cuencaOrigen || null,
      cuencaDestino: registro.lugarDescarga || null,
      lugarRetorno: registro.lugarDescarga || null,
      retornoValido: true,
      observacion: registro.origenAgua ? `Origen: ${registro.origenAgua}` : null,
    },
  }
  const guardado = idServidor
    ? await actualizarDatoHidrico(idServidor, payload)
    : await crearDatoHidrico(payload)
  return String(guardado.id)
}

async function persistirGris(
  registro: RegistroGris,
  ctx: ContextoPersistenciaHidrica,
  idServidor?: string,
): Promise<string> {
  const actividad = resolverActividad(
    ctx.opciones.actividades,
    ctx.actividadId,
    registro.actividad,
  )
  const unidadVolumen = unidadPorSimbolo(ctx.opciones.unidades, registro.unidadVolumen)
  const unidadConc = unidadPorSimbolo(ctx.opciones.unidades, registro.unidadConcentracion)
  const contaminante = contaminantePorNombre(ctx.opciones.contaminantes, registro.contaminante)
  const payload = {
    actividadId: Number(actividad.id),
    periodoId: Number(ctx.periodoId),
    tipoRegistro: 'VERTIMIENTO',
    componenteHidricoId: componenteId(ctx.opciones, 'GRIS'),
    unidadId: Number(unidadVolumen.id),
    cantidad: decimal(registro.volumenVertimiento),
    fuenteDato: registro.fuenteDocumental || null,
    detalleVertimiento: {
      contaminanteHidricoId: Number(contaminante.id),
      criterioCalidadHidricoId: registro.criterioCalidadId ? Number(registro.criterioCalidadId) : null,
      volumenDescarga: decimal(registro.volumenVertimiento),
      unidadVolumenId: Number(unidadVolumen.id),
      concentracionEfluente: decimal(registro.concentracion),
      concentracionNatural: decimal(registro.concentracionNatural),
      concentracionMaxima: decimal(registro.criterioCalidadAmbiental),
      unidadConcentracionId: Number(unidadConc.id),
      cuerpoReceptor: registro.cuerpoReceptor || null,
      fuenteCriterio: registro.fuenteDocumental || null,
    },
  }
  const guardado = idServidor
    ? await actualizarDatoHidrico(idServidor, payload)
    : await crearDatoHidrico(payload)
  const id = String(guardado.id)
  if (registro.soporteLaboratorio) {
    await subirSoporteDatoHidrico(id, registro.soporteLaboratorio)
  }
  return id
}

async function persistirProducto(
  registro: RegistroProducto,
  ctx: ContextoPersistenciaHidrica,
  idServidor?: string,
): Promise<string> {
  if (!registro.factor?.id) {
    throw new Error(
      'El producto no tiene factor hídrico oficial completo; regístralo cuando exista un factor aprobado',
    )
  }
  const unidad = unidadPorSimbolo(ctx.opciones.unidades, registro.unidad)
  const payload = {
    organizacionId: Number(ctx.organizacionId),
    sedeId: Number(ctx.sedeId),
    periodoId: Number(ctx.periodoId),
    productoHidricoId: Number(registro.productoId),
    factorHidricoProductoId: Number(registro.factor.id),
    unidadId: Number(unidad.id),
    cantidad: decimal(registro.cantidad),
    paisOrigen: registro.paisOrigen || null,
    regionOrigen: registro.regionProcedencia || null,
    observacion: registro.presentacion
      ? `Presentación: ${registro.presentacion}`
      : null,
  }
  if (idServidor) {
    // No hay PATCH de productos de uso; se recrea marcando el anterior como rechazado vía dato directo no aplica.
    // Para edición simple, dejamos el id existente y pedimos al usuario recalcular.
    throw new Error('La edición de productos ya persistidos aún no está disponible; elimínalo y vuelve a agregarlo')
  }
  const respuesta = await api<{ data: { id: number } }>('/datos-hidricos-productos', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  return String(respuesta.data.id)
}

/** Persiste un registro de captura Meble en el backend y devuelve el id de servidor. */
export async function persistirRegistroHidrico(
  registro: RegistroDatoHidrico,
  ctx: ContextoPersistenciaHidrica,
  idServidorExistente?: string,
): Promise<string> {
  if (registro.tipo === 'verde') return persistirVerde(registro, ctx, idServidorExistente)
  if (registro.tipo === 'azul') return persistirAzul(registro, ctx, idServidorExistente)
  if (registro.tipo === 'gris') return persistirGris(registro, ctx, idServidorExistente)
  return persistirProducto(registro, ctx, idServidorExistente)
}

export async function rechazarDatoHidrico(id: string): Promise<void> {
  await api(`/datos-hidricos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ estadoRegistro: 'RECHAZADO' }),
  })
}

interface ProductoApi {
  id: number
  codigo: string
  nombre: string
  categoria: string
  descripcion: string | null
}

interface FactorApi {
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
  anioReferencia: number | null
  fuenteBibliografica: string
  metodologia: string | null
  estadoAprobacion: string
  esReferenciaGlobal: boolean
  active: boolean
}

function adaptarFactor(factor: FactorApi): FactorProductoHidrico {
  const valor =
    factor.factorTotal ??
    factor.factorVerde ??
    factor.factorAzul ??
    factor.factorGris ??
    '0'
  return {
    id: String(factor.id),
    valor,
    unidadEntrada: factor.unidadFuncionalSimbolo ?? '',
    unidadSalida: factor.unidadFactorSimbolo ?? '',
    fuente: factor.fuenteBibliografica,
    region: factor.region ?? factor.paisProduccion ?? '',
    referencia:
      factor.metodologia ||
      (factor.anioReferencia != null ? `Año ${factor.anioReferencia}` : factor.fuenteBibliografica),
  }
}

export async function buscarProductosCatalogo(
  texto: string,
  vigentesEn?: string,
): Promise<ProductoCatalogoHidrico[]> {
  const qs = new URLSearchParams()
  if (texto.trim()) qs.set('q', texto.trim())
  const respuesta = await api<{ data: ProductoApi[] }>(
    `/productos-hidricos?${qs.toString()}`,
  )
  const productos = respuesta.data
  const adaptados: ProductoCatalogoHidrico[] = []

  for (const producto of productos.slice(0, 25)) {
    const factorQs = new URLSearchParams({
      productoHidricoId: String(producto.id),
      soloAprobados: 'true',
    })
    if (vigentesEn) factorQs.set('vigentesEn', vigentesEn)
    const factoresRes = await api<{ data: FactorApi[] }>(
      `/factores-hidricos-productos?${factorQs.toString()}`,
    )
    const factor = factoresRes.data.find((f) => f.active) ?? null
    adaptados.push({
      id: String(producto.id),
      producto: producto.nombre,
      categoria: producto.categoria,
      presentacion: producto.descripcion?.trim() || producto.codigo,
      unidad: factor?.unidadFuncionalSimbolo ?? 'kg',
      paisOrigen: factor?.paisProduccion ?? '',
      regionProcedencia: factor?.region ?? '',
      factor: factor ? adaptarFactor(factor) : null,
    })
  }

  return adaptados
}

export function mensajeUsuarioCalculoHidrico(error: unknown): string {
  if (!(error instanceof ErrorApi)) {
    return error instanceof Error
      ? error.message
      : 'Ocurrió un problema inesperado al calcular la huella hídrica. Inténtalo nuevamente.'
  }
  if (error.status === 0) {
    return 'No fue posible comunicarse con el servicio de cálculo hídrico. Revisa tu conexión.'
  }
  if (error.status === 401 || error.status === 403) {
    return 'Tu sesión o tus permisos no permiten realizar este cálculo hídrico.'
  }
  if (error.status === 422) {
    return (
      error.message ||
      'No fue posible calcular con los datos seleccionados. Revisa registros, factores y vigencia metodológica.'
    )
  }
  if (error.status >= 500) {
    return 'No fue posible completar el cálculo por un problema del servicio. Inténtalo más tarde.'
  }
  // 404/409/otros: preferir el mensaje del backend cuando exista.
  if (error.message?.trim()) return error.message
  return 'No fue posible iniciar el cálculo hídrico. Revisa organización, sede, periodo y metodología.'
}

export function formatearVolumen(valor: string | null | undefined, unidad = 'm³'): string {
  if (valor == null || valor === '') return `— ${unidad}`
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return `${valor} ${unidad}`
  return `${numero.toLocaleString('es-CO', { maximumFractionDigits: 4 })} ${unidad}`
}
