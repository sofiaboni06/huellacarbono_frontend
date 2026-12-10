/**
 * Modelo del informe de huella hídrica.
 *
 * Se arma con la MISMA respuesta del motor hídrico que ya está en pantalla y con
 * los registros capturados por el usuario. No consulta la API: el PDF y el Excel
 * contienen exactamente lo que se ve en el paso de resultados.
 *
 * Sin dependencias de React ni del navegador para poder probarlo con `node --test`.
 */
import type { RegistroDatoHidrico } from '../../types/hidricos'
import type { CalculoHidrico, ResultadoHidricoLinea } from '../../types/hidricosCalculo'

export type FormatoExportacionHidrica = 'pdf' | 'excel'

export type SeccionHidricaId =
  | 'resumen'
  | 'verde'
  | 'azul'
  | 'gris'
  | 'productos'
  | 'consumoFisico'
  | 'extracciones'
  | 'retornos'
  | 'directa'
  | 'indirecta'
  | 'desglose'
  | 'trazabilidad'
  | 'metodologia'

export interface OpcionesExportacionHidrica {
  formato: FormatoExportacionHidrica
  secciones: Record<SeccionHidricaId, boolean>
  /** Fórmulas, factores y trazabilidad por registro. */
  incluirFormulas: boolean
  /** Gráficos de barras y composición. */
  incluirGraficas: boolean
}

export interface SeccionHidrica {
  id: SeccionHidricaId
  titulo: string
  descripcion: string
  grupo: 'componentes' | 'indicadores' | 'detalle'
}

export const SECCIONES_HIDRICAS: SeccionHidrica[] = [
  {
    id: 'resumen',
    titulo: 'Resumen general',
    descripcion: 'Identificación, resultado total y estado del cálculo.',
    grupo: 'componentes',
  },
  {
    id: 'verde',
    titulo: 'Huella verde',
    descripcion: 'Agua de lluvia evapotranspirada por los cultivos.',
    grupo: 'componentes',
  },
  {
    id: 'azul',
    titulo: 'Huella azul',
    descripcion: 'Agua captada menos retornos válidos.',
    grupo: 'componentes',
  },
  {
    id: 'gris',
    titulo: 'Huella gris',
    descripcion: 'Volumen de dilución de la carga contaminante.',
    grupo: 'componentes',
  },
  {
    id: 'productos',
    titulo: 'Productos (indirecta)',
    descripcion: 'Huella embebida en bienes y servicios comprados.',
    grupo: 'componentes',
  },
  {
    id: 'consumoFisico',
    titulo: 'Consumo físico',
    descripcion: 'Agua verde + azul realmente consumida.',
    grupo: 'indicadores',
  },
  {
    id: 'extracciones',
    titulo: 'Extracciones',
    descripcion: 'Volumen captado de fuentes superficiales o subterráneas.',
    grupo: 'indicadores',
  },
  {
    id: 'retornos',
    titulo: 'Retornos',
    descripcion: 'Volumen devuelto a la cuenca o al sistema.',
    grupo: 'indicadores',
  },
  {
    id: 'directa',
    titulo: 'Huella directa',
    descripcion: 'Operaciones propias de la organización.',
    grupo: 'indicadores',
  },
  {
    id: 'indirecta',
    titulo: 'Huella indirecta',
    descripcion: 'Cadena de suministro y productos adquiridos.',
    grupo: 'indicadores',
  },
  {
    id: 'desglose',
    titulo: 'Desglose completo',
    descripcion: 'Por componente, actividad, fuente y producto.',
    grupo: 'detalle',
  },
  {
    id: 'trazabilidad',
    titulo: 'Trazabilidad y fórmulas',
    descripcion: 'Fórmula, cantidades, parámetros, factores y fuentes.',
    grupo: 'detalle',
  },
  {
    id: 'metodologia',
    titulo: 'Metodología',
    descripcion: 'Fórmulas aplicadas, fuentes y versión metodológica.',
    grupo: 'detalle',
  },
]

const TODAS_LAS_SECCIONES = SECCIONES_HIDRICAS.map((seccion) => seccion.id)

export interface PresetHidrico {
  id: 'verde' | 'verde-gris' | 'verde-azul' | 'verde-azul-gris' | 'todo'
  etiqueta: string
  descripcion: string
  secciones: SeccionHidricaId[]
}

export const PRESETS_HIDRICOS: PresetHidrico[] = [
  {
    id: 'verde',
    etiqueta: 'Solo agua verde',
    descripcion: 'Resumen y huella verde.',
    secciones: ['resumen', 'verde', 'consumoFisico'],
  },
  {
    id: 'verde-gris',
    etiqueta: 'Verde y gris',
    descripcion: 'Huella verde y dilución de vertidos.',
    secciones: ['resumen', 'verde', 'gris', 'consumoFisico'],
  },
  {
    id: 'verde-azul',
    etiqueta: 'Verde y azul',
    descripcion: 'Incluye consumo físico, extracciones y retornos.',
    secciones: ['resumen', 'verde', 'azul', 'consumoFisico', 'extracciones', 'retornos'],
  },
  {
    id: 'verde-azul-gris',
    etiqueta: 'Verde, azul y gris',
    descripcion: 'Los tres componentes directos del agua.',
    secciones: [
      'resumen',
      'verde',
      'azul',
      'gris',
      'consumoFisico',
      'extracciones',
      'retornos',
    ],
  },
  {
    id: 'todo',
    etiqueta: 'Todo (recomendado)',
    descripcion: 'Componentes, productos, desglose, fórmulas y metodología.',
    secciones: [...TODAS_LAS_SECCIONES],
  },
]

function mapaSecciones(activas: readonly SeccionHidricaId[]): Record<SeccionHidricaId, boolean> {
  const mapa = {} as Record<SeccionHidricaId, boolean>
  for (const id of TODAS_LAS_SECCIONES) mapa[id] = activas.includes(id)
  return mapa
}

/** Opciones iniciales: todo incluido, listo para PDF. */
export function crearOpcionesExportacion(
  formato: FormatoExportacionHidrica = 'pdf',
): OpcionesExportacionHidrica {
  return {
    formato,
    secciones: mapaSecciones(TODAS_LAS_SECCIONES),
    incluirFormulas: true,
    incluirGraficas: true,
  }
}

export function aplicarPresetHidrico(
  preset: PresetHidrico,
  base: OpcionesExportacionHidrica,
): OpcionesExportacionHidrica {
  return {
    ...base,
    secciones: mapaSecciones(preset.secciones),
    incluirFormulas: preset.id === 'todo' ? true : base.incluirFormulas,
    incluirGraficas: true,
  }
}

export function alternarSeccionHidrica(
  opciones: OpcionesExportacionHidrica,
  id: SeccionHidricaId,
): OpcionesExportacionHidrica {
  const secciones = { ...opciones.secciones, [id]: !opciones.secciones[id] }
  // La trazabilidad necesita fórmulas para tener sentido.
  const incluirFormulas = id === 'trazabilidad' ? secciones.trazabilidad : opciones.incluirFormulas
  return { ...opciones, secciones, incluirFormulas }
}

export function tieneSeccionesSeleccionadas(opciones: OpcionesExportacionHidrica): boolean {
  return TODAS_LAS_SECCIONES.some((id) => opciones.secciones[id])
}

export function tituloSeccionHidrica(id: SeccionHidricaId): string {
  return SECCIONES_HIDRICAS.find((seccion) => seccion.id === id)?.titulo ?? id
}

// ---------------------------------------------------------------------------
// Formato y lectura de datos
// ---------------------------------------------------------------------------

export function numeroSeguro(valor: string | number | null | undefined): number {
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : 0
}

export function formatearNumeroHidrico(valor: string | number | null | undefined, decimales = 4): string {
  if (valor === null || valor === undefined || valor === '') return '—'
  const numero = Number(valor)
  if (!Number.isFinite(numero)) return String(valor)
  return numero.toLocaleString('es-CO', { maximumFractionDigits: decimales })
}

export function formatearVolumenHidrico(
  valor: string | number | null | undefined,
  unidad = 'm³',
): string {
  if (valor === null || valor === undefined || valor === '') return `— ${unidad}`
  return `${formatearNumeroHidrico(valor)} ${unidad}`
}

export function fechaHidrica(iso: string | null | undefined): string {
  if (!iso) return '—'
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return String(iso)
  return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function fechaHoraHidrica(iso: string | null | undefined): string {
  if (!iso) return '—'
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return String(iso)
  return fecha.toLocaleString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

type CodigoComponente = 'VERDE' | 'AZUL' | 'GRIS' | 'TOTAL' | 'OTRO'

export function codigoComponente(linea: ResultadoHidricoLinea): CodigoComponente {
  const codigo = (linea.componenteCodigo ?? '').toUpperCase()
  if (codigo === 'VERDE' || codigo === 'AZUL' || codigo === 'GRIS' || codigo === 'TOTAL') {
    return codigo
  }
  return 'OTRO'
}

export function nombreComponente(codigo: CodigoComponente): string {
  if (codigo === 'VERDE') return 'Agua verde'
  if (codigo === 'AZUL') return 'Agua azul'
  if (codigo === 'GRIS') return 'Agua gris'
  if (codigo === 'TOTAL') return 'Producto / indirecta'
  return 'Otro componente'
}

export function colorComponente(codigo: CodigoComponente | 'TOTAL'): string {
  if (codigo === 'VERDE') return '#16a34a'
  if (codigo === 'AZUL') return '#2563eb'
  if (codigo === 'GRIS') return '#64748b'
  return '#0891b2'
}

export function tituloLineaHidrica(
  linea: ResultadoHidricoLinea,
  registro?: RegistroDatoHidrico,
): string {
  if (registro?.tipo === 'verde') return `Agua verde · Cultivo ${registro.cultivo}`
  if (registro?.tipo === 'azul') return `Agua azul · ${registro.actividad}`
  if (registro?.tipo === 'gris') return `Agua gris · ${registro.contaminante}`
  if (registro?.tipo === 'producto') return `Producto · ${registro.producto}`
  if (linea.productoNombre) return `Producto · ${linea.productoNombre}`
  const codigo = codigoComponente(linea)
  const nombre = nombreComponente(codigo)
  return linea.actividadNombre ? `${nombre} · ${linea.actividadNombre}` : nombre
}

/** Empareja cada línea del motor con el registro capturado que la originó. */
export function emparejarRegistrosHidricos(
  lineas: ResultadoHidricoLinea[],
  registros: RegistroDatoHidrico[],
): Map<string, RegistroDatoHidrico> {
  const cola = {
    verde: registros.filter((registro) => registro.tipo === 'verde'),
    azul: registros.filter((registro) => registro.tipo === 'azul'),
    gris: registros.filter((registro) => registro.tipo === 'gris'),
    producto: registros.filter((registro) => registro.tipo === 'producto'),
  }
  const mapa = new Map<string, RegistroDatoHidrico>()
  for (const linea of lineas) {
    const codigo = codigoComponente(linea)
    let tipo: keyof typeof cola | null = null
    if (linea.modalidad === 'INDIRECTO' || codigo === 'TOTAL') tipo = 'producto'
    else if (codigo === 'VERDE') tipo = 'verde'
    else if (codigo === 'AZUL') tipo = 'azul'
    else if (codigo === 'GRIS') tipo = 'gris'
    if (!tipo) continue
    const siguiente = cola[tipo].shift()
    if (siguiente) mapa.set(linea.id, siguiente)
  }
  return mapa
}

function m3DeVolumen(valor: number, unidad: string): number {
  return unidad === 'L' ? valor / 1000 : valor
}

function areaEnMetros(registro: Extract<RegistroDatoHidrico, { tipo: 'verde' }>): number {
  return registro.unidadArea === 'ha' ? registro.areaCultivada * 10000 : registro.areaCultivada
}

function anioDe(texto: string | null | undefined): string {
  const coincidencia = (texto ?? '').match(/(?:19|20)\d{2}/)
  return coincidencia ? coincidencia[0] : '—'
}

function porcentaje(parte: number, total: number): number | null {
  return total > 0 ? (parte / total) * 100 : null
}

// ---------------------------------------------------------------------------
// Estado del resultado
// ---------------------------------------------------------------------------

export type EstadoHidricoId = 'calculado' | 'parcial' | 'pendiente' | 'sin-datos' | 'error'

export interface EstadoResultadoHidricoCalculado {
  id: EstadoHidricoId
  etiqueta: string
  descripcion: string
  problemas: string[]
  tono: 'exito' | 'aviso' | 'error' | 'neutro'
}

export function evaluarEstadoHidrico(
  resultado: CalculoHidrico,
  registros: RegistroDatoHidrico[],
): EstadoResultadoHidricoCalculado {
  const problemas: string[] = []
  const totalLineas = resultado.resultados.length
  const sumaTotales =
    numeroSeguro(resultado.totalHuella) +
    numeroSeguro(resultado.totalVerde) +
    numeroSeguro(resultado.totalAzul) +
    numeroSeguro(resultado.totalGris) +
    numeroSeguro(resultado.totalIndirecto)

  for (const registro of registros) {
    if (registro.estado !== 'validado') {
      problemas.push(`${nombreRegistro(registro)}: pendiente de validación en captura.`)
    }
    if (registro.tipo === 'producto' && !registro.factor) {
      problemas.push(`${registro.producto}: pendiente de factor oficial del catálogo.`)
    }
    if (registro.tipo === 'gris' && !registro.soporteLaboratorio) {
      problemas.push(`${registro.actividad}: pendiente de soporte de laboratorio.`)
    }
  }

  if ((resultado.estado ?? '').toUpperCase().includes('ERROR')) {
    return {
      id: 'error',
      etiqueta: 'Error de cálculo',
      descripcion: 'El motor reportó un error. Revisa los registros y vuelve a calcular.',
      problemas,
      tono: 'error',
    }
  }
  if (totalLineas === 0 && sumaTotales <= 0) {
    return {
      id: 'sin-datos',
      etiqueta: 'Sin datos calculables',
      descripcion: 'No hay líneas de resultado ni totales para este cálculo.',
      problemas,
      tono: 'neutro',
    }
  }
  if (problemas.length > 0) {
    if (sumaTotales > 0) {
      return {
        id: 'parcial',
        etiqueta: 'Parcial',
        descripcion:
          'El resultado se calculó con la información disponible, pero hay datos pendientes.',
        problemas,
        tono: 'aviso',
      }
    }
    return {
      id: 'pendiente',
      etiqueta: 'Pendiente de información',
      descripcion: 'Falta información para completar el cálculo de la huella hídrica.',
      problemas,
      tono: 'aviso',
    }
  }
  return {
    id: 'calculado',
    etiqueta: 'Calculado',
    descripcion: 'El cálculo se completó con todos los registros validados.',
    problemas,
    tono: 'exito',
  }
}

export function nombreRegistro(registro: RegistroDatoHidrico): string {
  if (registro.tipo === 'verde') return `Cultivo ${registro.cultivo}`
  if (registro.tipo === 'producto') return registro.producto
  return registro.actividad
}

// ---------------------------------------------------------------------------
// Bloques del informe
// ---------------------------------------------------------------------------

export interface FilaHidrica {
  concepto: string
  valor: string
  detalle: string
}

export interface BloqueHidrico {
  id: SeccionHidricaId
  titulo: string
  descripcion: string
  filas: FilaHidrica[]
}

export interface ComponenteResumenHidrico {
  id: 'total' | 'verde' | 'azul' | 'gris' | 'producto'
  etiqueta: string
  valor: number
  color: string
  porcentaje: number | null
}

export interface DesgloseHidricoCalculado {
  porComponente: FilaHidrica[]
  porActividad: FilaHidrica[]
  porFuente: FilaHidrica[]
  porProducto: FilaHidrica[]
  directos: FilaHidrica[]
  indirectos: FilaHidrica[]
}

export interface LineaTrazabilidadHidrica {
  id: string
  componente: string
  concepto: string
  formula: string
  cantidadOriginal: string
  unidadOriginal: string
  cantidadNormalizada: string
  parametro: string
  factor: string
  fuente: string
  anioReferencia: string
  versionMetodologica: string
  valor: string
  unidad: string
}

export interface ReferenciaMetodologicaHidrica {
  titulo: string
  formula: string
  fuente: string
}

export interface ContextoInformeHidrico {
  organizacionNombre?: string | null
  sedeNombre?: string | null
  periodoNombre?: string | null
  actividadNombre?: string | null
  metodologiaNombre?: string | null
  numeroVersion?: string | null
}

export interface ModeloInformeHidrico {
  organizacion: string
  sede: string
  periodo: string
  actividad: string
  metodologia: string
  versionMetodologica: string
  motor: string
  fechaCalculo: string
  generado: string
  unidad: string
  total: number
  estado: EstadoResultadoHidricoCalculado
  componentes: ComponenteResumenHidrico[]
  identificacion: [string, string][]
  bloques: BloqueHidrico[]
  desglose: DesgloseHidricoCalculado
  trazabilidad: LineaTrazabilidadHidrica[]
  referencias: ReferenciaMetodologicaHidrica[]
  secciones: SeccionHidricaId[]
  opciones: OpcionesExportacionHidrica
  notas: string[]
}

function agruparLineas(
  lineas: ResultadoHidricoLinea[],
  clave: (linea: ResultadoHidricoLinea) => string,
  unidad: string,
): FilaHidrica[] {
  const mapa = new Map<string, { total: number; lineas: number }>()
  for (const linea of lineas) {
    const nombre = clave(linea) || 'Sin clasificar'
    const actual = mapa.get(nombre) ?? { total: 0, lineas: 0 }
    actual.total += numeroSeguro(linea.valor)
    actual.lineas += 1
    mapa.set(nombre, actual)
  }
  return [...mapa.entries()]
    .sort((a, b) => b[1].total - a[1].total)
    .map(([nombre, datos]) => ({
      concepto: nombre,
      valor: formatearVolumenHidrico(datos.total, unidad),
      detalle: `${datos.lineas} línea${datos.lineas === 1 ? '' : 's'} de resultado`,
    }))
}

export function construirDesgloseHidrico(
  resultado: CalculoHidrico,
  registros: RegistroDatoHidrico[],
  unidad: string,
): DesgloseHidricoCalculado {
  const lineas = resultado.resultados
  const directas = lineas.filter((linea) => linea.modalidad !== 'INDIRECTO')
  const indirectas = lineas.filter((linea) => linea.modalidad === 'INDIRECTO')

  const porComponente = agruparLineas(
    lineas,
    (linea) => nombreComponente(codigoComponente(linea)),
    unidad,
  )

  const porActividad = agruparLineas(
    lineas,
    (linea) => linea.actividadNombre || 'Sin actividad asociada',
    unidad,
  )

  const porProducto = agruparLineas(
    indirectas,
    (linea) => linea.productoNombre || 'Producto sin nombre',
    unidad,
  )

  const fuentes = new Map<string, { captado: number; retornado: number }>()
  for (const registro of registros) {
    if (registro.tipo !== 'azul') continue
    const clave = [registro.origenAgua, registro.cuencaOrigen].filter(Boolean).join(' · ') || 'Fuente sin nombre'
    const actual = fuentes.get(clave) ?? { captado: 0, retornado: 0 }
    actual.captado += m3DeVolumen(registro.volumenCaptado, registro.unidadVolumen)
    actual.retornado += m3DeVolumen(registro.volumenRetornado, registro.unidadVolumen)
    fuentes.set(clave, actual)
  }
  const porFuente: FilaHidrica[] = [...fuentes.entries()]
    .sort((a, b) => b[1].captado - a[1].captado)
    .map(([nombre, datos]) => {
      const neto = Math.max(datos.captado - datos.retornado, 0)
      return {
        concepto: nombre,
        valor: formatearVolumenHidrico(neto, unidad),
        detalle: `Captado ${formatearVolumenHidrico(datos.captado, unidad)} · Retornado ${formatearVolumenHidrico(datos.retornado, unidad)}`,
      }
    })

  return {
    porComponente,
    porActividad,
    porFuente,
    porProducto,
    directos: agruparLineas(directas, (linea) => nombreComponente(codigoComponente(linea)), unidad),
    indirectos: agruparLineas(indirectas, (linea) => linea.productoNombre || 'Producto sin nombre', unidad),
  }
}

function resumenFilas(
  registros: RegistroDatoHidrico[],
  tipo: RegistroDatoHidrico['tipo'],
  lineaDe: (registro: RegistroDatoHidrico, emparejado?: ResultadoHidricoLinea) => FilaHidrica,
  lineas: ResultadoHidricoLinea[],
  emparejados: Map<string, RegistroDatoHidrico>,
): FilaHidrica[] {
  const filas: FilaHidrica[] = []
  const registrosTipo = registros.filter((registro) => registro.tipo === tipo)
  const idsUsados = new Set<string>()
  for (const registro of registrosTipo) {
    const linea = lineas.find((item) => emparejados.get(item.id)?.id === registro.id)
    if (linea) idsUsados.add(linea.id)
    filas.push(lineaDe(registro, linea))
  }
  for (const linea of lineas) {
    if (idsUsados.has(linea.id)) continue
    if (codigoComponente(linea) !== tipo.toUpperCase() && tipo !== 'producto') continue
    if (tipo === 'producto' && linea.modalidad !== 'INDIRECTO' && codigoComponente(linea) !== 'TOTAL') {
      continue
    }
    filas.push(lineaDe(linea as unknown as RegistroDatoHidrico, linea))
  }
  return filas
}

function filaVerde(registro: RegistroDatoHidrico, linea?: ResultadoHidricoLinea): FilaHidrica {
  if (registro.tipo !== 'verde') {
    return {
      concepto: 'Agua verde',
      valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
      detalle: linea?.formula ?? 'Resultado del motor hídrico',
    }
  }
  return {
    concepto: `Cultivo ${registro.cultivo}`,
    valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
    detalle: `${registro.areaCultivada} ${registro.unidadArea} · ET0 ${registro.et0} mm · Kc ${registro.kc} · ET verde ${registro.evapotranspiracionVerde} mm`,
  }
}

function filaAzul(registro: RegistroDatoHidrico, linea?: ResultadoHidricoLinea): FilaHidrica {
  if (registro.tipo !== 'azul') {
    return {
      concepto: 'Agua azul',
      valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
      detalle: linea?.formula ?? 'Resultado del motor hídrico',
    }
  }
  return {
    concepto: registro.actividad,
    valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
    detalle: `${registro.origenAgua} · Captado ${registro.volumenCaptado} ${registro.unidadVolumen} · Retornado ${registro.volumenRetornado} ${registro.unidadVolumen}`,
  }
}

function filaGris(registro: RegistroDatoHidrico, linea?: ResultadoHidricoLinea): FilaHidrica {
  if (registro.tipo !== 'gris') {
    return {
      concepto: 'Agua gris',
      valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
      detalle: linea?.formula ?? 'Resultado del motor hídrico',
    }
  }
  return {
    concepto: `${registro.actividad} · ${registro.contaminante}`,
    valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
    detalle: `Vertido ${registro.volumenVertimiento} ${registro.unidadVolumen} · Ceff ${registro.concentracion} / Cnat ${registro.concentracionNatural} / Cmax ${registro.criterioCalidadAmbiental} ${registro.unidadConcentracion}`,
  }
}

function filaProducto(registro: RegistroDatoHidrico, linea?: ResultadoHidricoLinea): FilaHidrica {
  if (registro.tipo !== 'producto') {
    return {
      concepto: linea?.productoNombre ?? 'Producto',
      valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
      detalle: linea?.formula ?? 'Huella indirecta del producto',
    }
  }
  const factor = registro.factor
  return {
    concepto: registro.producto,
    valor: formatearVolumenHidrico(linea?.valor, linea?.unidadSimbolo ?? 'm³'),
    detalle: `${registro.cantidad} ${registro.unidad} · ${
      factor ? `${factor.valor} ${factor.unidadSalida}/${factor.unidadEntrada}` : 'sin factor oficial'
    }`,
  }
}

function bloquesSeleccionados(
  resultado: CalculoHidrico,
  registros: RegistroDatoHidrico[],
  emparejados: Map<string, RegistroDatoHidrico>,
  unidad: string,
  opciones: OpcionesExportacionHidrica,
): BloqueHidrico[] {
  const lineas = resultado.resultados
  const verde = numeroSeguro(resultado.totalVerde)
  const azul = numeroSeguro(resultado.totalAzul)
  const gris = numeroSeguro(resultado.totalGris)
  const fisico = numeroSeguro(resultado.totalConsumoFisico)
  const indirecto = numeroSeguro(resultado.totalIndirecto)
  const total = numeroSeguro(resultado.totalHuella)

  const extracciones = registros
    .filter((registro) => registro.tipo === 'azul')
    .reduce((suma, registro) => suma + m3DeVolumen(registro.volumenCaptado, registro.unidadVolumen), 0)
  const retornos = registros
    .filter((registro) => registro.tipo === 'azul')
    .reduce((suma, registro) => suma + m3DeVolumen(registro.volumenRetornado, registro.unidadVolumen), 0)

  const directas = lineas.filter((linea) => linea.modalidad !== 'INDIRECTO')
  const indirectas = lineas.filter((linea) => linea.modalidad === 'INDIRECTO')
  const totalDirecto = directas.reduce((suma, linea) => suma + numeroSeguro(linea.valor), 0)
  const totalIndirecto = indirectas.reduce((suma, linea) => suma + numeroSeguro(linea.valor), 0)

  const bloques: BloqueHidrico[] = []

  if (opciones.secciones.verde) {
    bloques.push({
      id: 'verde',
      titulo: 'Huella verde',
      descripcion: 'Agua de lluvia evapotranspirada por los cultivos durante el ciclo productivo.',
      filas: [
        {
          concepto: 'Total huella verde',
          valor: formatearVolumenHidrico(verde, unidad),
          detalle:
            resultado.porcentajeVerde != null
              ? `${formatearNumeroHidrico(resultado.porcentajeVerde, 2)}% del consumo físico`
              : 'Componente verde del cálculo',
        },
        ...resumenFilas(registros, 'verde', filaVerde, lineas, emparejados),
      ],
    })
  }

  if (opciones.secciones.azul) {
    bloques.push({
      id: 'azul',
      titulo: 'Huella azul',
      descripcion: 'Agua superficial o subterránea consumida: captación menos retornos válidos.',
      filas: [
        {
          concepto: 'Total huella azul',
          valor: formatearVolumenHidrico(azul, unidad),
          detalle:
            resultado.porcentajeAzul != null
              ? `${formatearNumeroHidrico(resultado.porcentajeAzul, 2)}% del consumo físico`
              : 'Componente azul del cálculo',
        },
        ...resumenFilas(registros, 'azul', filaAzul, lineas, emparejados),
      ],
    })
  }

  if (opciones.secciones.gris) {
    bloques.push({
      id: 'gris',
      titulo: 'Huella gris',
      descripcion: 'Volumen de agua necesario para asimilar la carga contaminante hasta el criterio del receptor.',
      filas: [
        {
          concepto: 'Total huella gris',
          valor: formatearVolumenHidrico(gris, unidad),
          detalle: 'Dilución de la carga contaminante vertida',
        },
        ...resumenFilas(registros, 'gris', filaGris, lineas, emparejados),
      ],
    })
  }

  if (opciones.secciones.productos) {
    bloques.push({
      id: 'productos',
      titulo: 'Productos (huella indirecta)',
      descripcion: 'Huella hídrica embebida en bienes y servicios adquiridos por la organización.',
      filas: [
        {
          concepto: 'Total huella indirecta',
          valor: formatearVolumenHidrico(indirecto, unidad),
          detalle: `${indirectas.length} línea${indirectas.length === 1 ? '' : 's'} de producto`,
        },
        ...resumenFilas(registros, 'producto', filaProducto, lineas, emparejados),
      ],
    })
  }

  if (opciones.secciones.consumoFisico) {
    bloques.push({
      id: 'consumoFisico',
      titulo: 'Consumo físico',
      descripcion: 'Agua verde y azul efectivamente consumida en las operaciones.',
      filas: [
        {
          concepto: 'Consumo físico total',
          valor: formatearVolumenHidrico(fisico, unidad),
          detalle: 'Huella verde + huella azul',
        },
        {
          concepto: 'Huella verde',
          valor: formatearVolumenHidrico(verde, unidad),
          detalle: total > 0 ? `${formatearNumeroHidrico(porcentaje(verde, total), 2)}% de la huella total` : '—',
        },
        {
          concepto: 'Huella azul',
          valor: formatearVolumenHidrico(azul, unidad),
          detalle: total > 0 ? `${formatearNumeroHidrico(porcentaje(azul, total), 2)}% de la huella total` : '—',
        },
      ],
    })
  }

  if (opciones.secciones.extracciones) {
    bloques.push({
      id: 'extracciones',
      titulo: 'Extracciones de agua',
      descripcion: 'Volumen captado de fuentes superficiales o subterráneas.',
      filas: [
        {
          concepto: 'Extracciones totales',
          valor: formatearVolumenHidrico(extracciones, unidad),
          detalle: `${registros.filter((registro) => registro.tipo === 'azul').length} registro(s) de captación`,
        },
        ...registros
          .filter((registro) => registro.tipo === 'azul')
          .map((registro) => ({
            concepto: `${registro.actividad} · ${registro.origenAgua}`,
            valor: formatearVolumenHidrico(
              m3DeVolumen(registro.volumenCaptado, registro.unidadVolumen),
              unidad,
            ),
            detalle: `${registro.cuencaOrigen || 'Cuenca no indicada'} · ${registro.fecha || 'Sin fecha'}`,
          })),
      ],
    })
  }

  if (opciones.secciones.retornos) {
    bloques.push({
      id: 'retornos',
      titulo: 'Retornos de agua',
      descripcion: 'Volumen devuelto a la cuenca o al sistema después del uso.',
      filas: [
        {
          concepto: 'Retornos totales',
          valor: formatearVolumenHidrico(retornos, unidad),
          detalle: `${registros.filter((registro) => registro.tipo === 'azul').length} registro(s) de captación`,
        },
        ...registros
          .filter((registro) => registro.tipo === 'azul')
          .map((registro) => ({
            concepto: `${registro.actividad} · ${registro.lugarDescarga || 'Descarga no indicada'}`,
            valor: formatearVolumenHidrico(
              m3DeVolumen(registro.volumenRetornado, registro.unidadVolumen),
              unidad,
            ),
            detalle: `${registro.cuencaOrigen || 'Cuenca no indicada'} · ${registro.fecha || 'Sin fecha'}`,
          })),
      ],
    })
  }

  if (opciones.secciones.directa) {
    bloques.push({
      id: 'directa',
      titulo: 'Huella directa',
      descripcion: 'Consumo de agua de las operaciones propias de la organización.',
      filas: [
        {
          concepto: 'Total huella directa',
          valor: formatearVolumenHidrico(totalDirecto, unidad),
          detalle: `${directas.length} línea${directas.length === 1 ? '' : 's'} directa(s)`,
        },
        ...agruparLineas(directas, (linea) => nombreComponente(codigoComponente(linea)), unidad),
      ],
    })
  }

  if (opciones.secciones.indirecta) {
    bloques.push({
      id: 'indirecta',
      titulo: 'Huella indirecta',
      descripcion: 'Consumo de agua asociado a la cadena de suministro y productos adquiridos.',
      filas: [
        {
          concepto: 'Total huella indirecta',
          valor: formatearVolumenHidrico(Math.max(totalIndirecto, indirecto), unidad),
          detalle: `${indirectas.length} línea${indirectas.length === 1 ? '' : 's'} indirecta(s)`,
        },
        ...agruparLineas(indirectas, (linea) => linea.productoNombre || 'Producto sin nombre', unidad),
      ],
    })
  }

  return bloques
}

export function construirTrazabilidad(
  resultado: CalculoHidrico,
  emparejados: Map<string, RegistroDatoHidrico>,
  contexto: ContextoInformeHidrico,
): LineaTrazabilidadHidrica[] {
  const metodo = contexto.metodologiaNombre || resultado.metodologiaNombre
  const version = contexto.numeroVersion || resultado.numeroVersion
  const versionMetodologica = `${metodo}${version ? ` · v${version}` : ''}`

  return resultado.resultados.map((linea) => {
    const registro = emparejados.get(linea.id)
    const codigo = codigoComponente(linea)
    let cantidadOriginal = '—'
    let unidadOriginal = '—'
    let cantidadNormalizada = '—'
    let parametro = '—'
    let factor = '—'
    let fuente = linea.fuenteMetodologica || 'Water Footprint Network'

    if (registro?.tipo === 'verde') {
      const area = areaEnMetros(registro)
      const normalizada = (area * registro.evapotranspiracionVerde) / 1000
      cantidadOriginal = `${registro.areaCultivada} ${registro.unidadArea}`
      unidadOriginal = registro.unidadArea
      cantidadNormalizada = formatearVolumenHidrico(normalizada, 'm³')
      parametro = `ET0 ${registro.et0} mm · Kc ${registro.kc} · Precipitación efectiva ${registro.precipitacionEfectiva} mm`
      factor = `ET verde ${registro.evapotranspiracionVerde} mm`
    } else if (registro?.tipo === 'azul') {
      const captado = m3DeVolumen(registro.volumenCaptado, registro.unidadVolumen)
      const retornado = m3DeVolumen(registro.volumenRetornado, registro.unidadVolumen)
      cantidadOriginal = `${registro.volumenCaptado} ${registro.unidadVolumen}`
      unidadOriginal = registro.unidadVolumen
      cantidadNormalizada = formatearVolumenHidrico(Math.max(captado - retornado, 0), 'm³')
      parametro = `Retorno ${registro.volumenRetornado} ${registro.unidadVolumen} · ${registro.origenAgua}`
      factor = 'Captación − retorno válido'
    } else if (registro?.tipo === 'gris') {
      const vertido = m3DeVolumen(registro.volumenVertimiento, registro.unidadVolumen)
      const diferenciaCarga = registro.concentracion - registro.concentracionNatural
      const diferenciaCriterio = registro.criterioCalidadAmbiental - registro.concentracionNatural
      const normalizada = diferenciaCriterio > 0 ? (vertido * diferenciaCarga) / diferenciaCriterio : null
      cantidadOriginal = `${registro.volumenVertimiento} ${registro.unidadVolumen}`
      unidadOriginal = registro.unidadVolumen
      cantidadNormalizada = normalizada == null ? '—' : formatearVolumenHidrico(normalizada, 'm³')
      parametro = `Ceff ${registro.concentracion} · Cnat ${registro.concentracionNatural} · Cmax ${registro.criterioCalidadAmbiental} ${registro.unidadConcentracion}`
      factor = '(Ceff − Cnat) / (Cmax − Cnat)'
      fuente = registro.fuenteDocumental || fuente
    } else if (registro?.tipo === 'producto') {
      const productoFactor = registro.factor
      cantidadOriginal = `${registro.cantidad} ${registro.unidad}`
      unidadOriginal = registro.unidad
      cantidadNormalizada =
        productoFactor && productoFactor.unidadEntrada === registro.unidad
          ? `${registro.cantidad} ${productoFactor.unidadEntrada}`
          : '—'
      parametro = `${registro.presentacion || registro.categoria || 'Producto'} · ${registro.paisOrigen || 'Origen no indicado'}`
      factor = productoFactor
        ? `${productoFactor.valor} ${productoFactor.unidadSalida}/${productoFactor.unidadEntrada}`
        : 'Sin factor oficial'
      fuente = productoFactor?.fuente || productoFactor?.referencia || fuente
    }

    const anioReferencia =
      registro?.tipo === 'producto'
        ? anioDe(registro.factor?.referencia || registro.factor?.fuente)
        : registro?.tipo === 'gris'
          ? anioDe(registro.fuenteDocumental)
          : anioDe(linea.fuenteMetodologica)

    return {
      id: linea.id,
      componente: nombreComponente(codigo),
      concepto: tituloLineaHidrica(linea, registro),
      formula: linea.formula || 'Fórmula no reportada por el motor',
      cantidadOriginal,
      unidadOriginal,
      cantidadNormalizada,
      parametro,
      factor,
      fuente,
      anioReferencia,
      versionMetodologica,
      valor: formatearNumeroHidrico(linea.valor),
      unidad: linea.unidadSimbolo || resultado.unidadResultadoSimbolo || 'm³',
    }
  })
}

function referenciasMetodologicas(
  resultado: CalculoHidrico,
  contexto: ContextoInformeHidrico,
): ReferenciaMetodologicaHidrica[] {
  const fuente = resultado.metodologiaNombre || contexto.metodologiaNombre || 'Water Footprint Network'
  const referencias: ReferenciaMetodologicaHidrica[] = []
  const vistas = new Set<string>()
  for (const linea of resultado.resultados) {
    const formula = linea.formula?.trim()
    if (!formula || vistas.has(formula)) continue
    vistas.add(formula)
    referencias.push({
      titulo: `Fórmula aplicada · ${nombreComponente(codigoComponente(linea))}`,
      formula,
      fuente: linea.fuenteMetodologica || fuente,
    })
  }
  if (!referencias.length) {
    referencias.push(
      {
        titulo: 'Huella verde',
        formula: 'HH verde = área cultivada × ET verde (ET0 × Kc − precipitación efectiva)',
        fuente,
      },
      {
        titulo: 'Huella azul',
        formula: 'HH azul = volumen captado − volumen retornado',
        fuente,
      },
      {
        titulo: 'Huella gris',
        formula: 'HH gris = volumen vertido × (Ceff − Cnat) / (Cmax − Cnat)',
        fuente,
      },
      {
        titulo: 'Huella indirecta',
        formula: 'HH indirecta = cantidad del producto × factor de huella hídrica',
        fuente,
      },
    )
  }
  return referencias
}

// ---------------------------------------------------------------------------
// Construcción del informe
// ---------------------------------------------------------------------------

export function construirInformeHidrico(
  resultado: CalculoHidrico,
  registros: RegistroDatoHidrico[],
  contexto: ContextoInformeHidrico,
  opciones: OpcionesExportacionHidrica,
  generado: Date = new Date(),
): ModeloInformeHidrico {
  const unidad = resultado.unidadResultadoSimbolo || 'm³'
  const total = numeroSeguro(resultado.totalHuella)
  const estado = evaluarEstadoHidrico(resultado, registros)
  const emparejados = emparejarRegistrosHidricos(resultado.resultados, registros)

  const verde = numeroSeguro(resultado.totalVerde)
  const azul = numeroSeguro(resultado.totalAzul)
  const gris = numeroSeguro(resultado.totalGris)
  const indirecto = numeroSeguro(resultado.totalIndirecto)

  const componentes: ComponenteResumenHidrico[] = [
    {
      id: 'total',
      etiqueta: 'Huella hídrica',
      valor: total,
      color: colorComponente('TOTAL'),
      porcentaje: total > 0 ? 100 : null,
    },
    {
      id: 'verde',
      etiqueta: 'Huella verde',
      valor: verde,
      color: colorComponente('VERDE'),
      porcentaje: porcentaje(verde, total),
    },
    {
      id: 'azul',
      etiqueta: 'Huella azul',
      valor: azul,
      color: colorComponente('AZUL'),
      porcentaje: porcentaje(azul, total),
    },
    {
      id: 'gris',
      etiqueta: 'Huella gris',
      valor: gris,
      color: colorComponente('GRIS'),
      porcentaje: porcentaje(gris, total),
    },
    {
      id: 'producto',
      etiqueta: 'Huella indirecta',
      valor: indirecto,
      color: colorComponente('TOTAL'),
      porcentaje: porcentaje(indirecto, total),
    },
  ]

  const organizacion = contexto.organizacionNombre || resultado.organizacionNombre || '—'
  const sede = contexto.sedeNombre || resultado.sedeNombre || 'Organización completa'
  const periodo = contexto.periodoNombre || resultado.periodoNombre || '—'
  const actividad = contexto.actividadNombre || '—'
  const metodologia = contexto.metodologiaNombre || resultado.metodologiaNombre || '—'
  const version = contexto.numeroVersion || resultado.numeroVersion || ''

  const identificacion: [string, string][] = [
    ['Organización', organizacion],
    ['Sede', sede],
    ['Periodo', periodo],
    ['Actividad del proceso', actividad],
    ['Metodología', version ? `${metodologia} · v${version}` : metodologia],
    ['Motor de cálculo', resultado.versionMotor || '—'],
    ['Fecha del cálculo', fechaHidrica(resultado.fechaCalculo)],
    ['Estado del resultado', estado.etiqueta],
  ]

  const secciones = TODAS_LAS_SECCIONES.filter((id) => opciones.secciones[id])
  const bloques = bloquesSeleccionados(resultado, registros, emparejados, unidad, opciones)
  const desglose = construirDesgloseHidrico(resultado, registros, unidad)
  const trazabilidad =
    opciones.secciones.trazabilidad && opciones.incluirFormulas
      ? construirTrazabilidad(resultado, emparejados, contexto)
      : []

  const notas = [...estado.problemas]
  if (estado.problemas.length === 0) {
    notas.push('Todas las líneas y registros usados en el cálculo están validados.')
  }
  if (resultado.observacion) notas.push(`Observación del cálculo: ${resultado.observacion}`)

  return {
    organizacion,
    sede,
    periodo,
    actividad,
    metodologia,
    versionMetodologica: version ? `${metodologia} · v${version}` : metodologia,
    motor: resultado.versionMotor || '—',
    fechaCalculo: fechaHidrica(resultado.fechaCalculo),
    generado: fechaHoraHidrica(generado.toISOString()),
    unidad,
    total,
    estado,
    componentes,
    identificacion,
    bloques,
    desglose,
    trazabilidad,
    referencias: referenciasMetodologicas(resultado, contexto),
    secciones,
    opciones,
    notas,
  }
}

/** Nombre estable del archivo exportado, sin caracteres inválidos. */
export function nombreArchivoInformeHidrico(
  modelo: ModeloInformeHidrico,
  extension: 'pdf' | 'xls',
): string {
  const limpiar = (texto: string) =>
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'General'
  return `Huella_Hidrica_${limpiar(modelo.organizacion)}_${limpiar(modelo.periodo)}.${extension}`
}
