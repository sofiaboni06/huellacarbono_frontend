/**
 * Formato de las estadísticas de carbono.
 *
 * Sin dependencias: lo usan la vista y las pruebas de `node --test`.
 * Regla central: un valor ausente (`null`) se muestra como «—» y nunca como 0.
 */

export const SIN_DATO = '—'

/** Texto decimal del backend → número solo para dibujar. `null` sigue siendo `null`. */
export function aNumeroGrafica(valor: string | null | undefined): number | null {
  if (valor === null || valor === undefined || valor.trim() === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) ? numero : null
}

/** Formato es-CO de un decimal en texto. Ausente → «—». */
export function formatoDecimal(valor: string | null | undefined, maximoDecimales = 2): string {
  const numero = aNumeroGrafica(valor)
  if (numero === null) return SIN_DATO
  if (numero !== 0 && Math.abs(numero) < 10 ** -maximoDecimales) {
    // Valores muy pequeños: más decimales para no mostrar un 0 engañoso.
    return numero.toLocaleString('es-CO', { maximumSignificantDigits: 3 })
  }
  return numero.toLocaleString('es-CO', { maximumFractionDigits: maximoDecimales })
}

export const UNIDAD_CARBONO = 't CO₂e'

/** Decimal con su unidad: «12,5 t CO₂e», «830 m³». Ausente → «—». */
export function formatoCantidad(
  valor: string | null | undefined,
  unidad: string,
  maximoDecimales = 2,
): string {
  const texto = formatoDecimal(valor, maximoDecimales)
  return texto === SIN_DATO ? SIN_DATO : `${texto} ${unidad}`
}

export function formatoToneladas(valor: string | null | undefined, maximoDecimales = 2): string {
  return formatoCantidad(valor, UNIDAD_CARBONO, maximoDecimales)
}

export function formatoPorcentaje(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return SIN_DATO
  return `${valor.toLocaleString('es-CO', { maximumFractionDigits: 1 })} %`
}

/** Variación con signo: «+12,4 %» / «−3 %». */
export function formatoVariacion(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return SIN_DATO
  const signo = valor > 0 ? '+' : valor < 0 ? '−' : ''
  return `${signo}${Math.abs(valor).toLocaleString('es-CO', { maximumFractionDigits: 1 })} %`
}

export type EstadoPeriodoTexto = 'SIN_CALCULO' | 'SIN_RESULTADOS_EN_FILTRO' | 'CON_RESULTADOS'

export function etiquetaEstadoPeriodo(estado: EstadoPeriodoTexto): string {
  switch (estado) {
    case 'SIN_CALCULO':
      return 'Sin cálculo'
    case 'SIN_RESULTADOS_EN_FILTRO':
      return 'Sin resultados con los filtros'
    default:
      return 'Con resultados'
  }
}

/** Etiqueta corta de un alcance: código si existe, si no el nombre. */
export function etiquetaAlcance(alcance: { codigo: string | null; nombre: string }): string {
  return alcance.nombre || alcance.codigo || 'Alcance'
}

/** Fecha ISO (UTC) → fecha y hora legibles en es-CO. */
export function formatoFechaHora(iso: string | null | undefined): string {
  if (!iso) return SIN_DATO
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return fecha.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
}

/** Clave de serie para un alcance en la gráfica apilada. */
export function claveAlcance(alcanceId: number): string {
  return `alcance_${alcanceId}`
}

interface PuntoConAlcances {
  periodo: string
  estado: EstadoPeriodoTexto
  tCo2e: string | null
  alcances: { alcanceId: number; tCo2e: string | null }[]
}

/**
 * Filas para Recharts: una por periodo, una columna por alcance.
 * Los alcances sin resultado quedan en `null` (sin barra), no en 0.
 */
export function filasAlcancesPorPeriodo(puntos: readonly PuntoConAlcances[]) {
  return puntos.map((punto) => {
    const fila: Record<string, string | number | null> = {
      periodo: punto.periodo,
      estado: punto.estado,
      total: aNumeroGrafica(punto.tCo2e),
    }
    for (const alcance of punto.alcances) fila[claveAlcance(alcance.alcanceId)] = aNumeroGrafica(alcance.tCo2e)
    return fila
  })
}

/** Alterna un id dentro de una lista de filtros. */
export function alternarId(lista: readonly number[], id: number): number[] {
  return lista.includes(id) ? lista.filter((item) => item !== id) : [...lista, id]
}

/**
 * Colores de las series, tomados de la paleta oficial (`styles/variables.css`).
 * Fuentes y categorías usan la posición; los alcances usan `colorAlcance`.
 */
export const PALETA_SERIES = [
  'var(--hv-turquesa)',
  'var(--hv-blue-2)',
  'var(--hv-verde)',
  'var(--hv-impacto)',
  'var(--hv-amber)',
  'var(--hv-agua-luz)',
  'var(--hv-azul-agua)',
  'var(--hv-celeste-brillo)',
] as const

export function colorSerie(indice: number): string {
  return PALETA_SERIES[indice % PALETA_SERIES.length]
}

/** Recorta etiquetas largas de los ejes; el tooltip muestra el nombre completo. */
export function recortar(texto: string, maximo = 22): string {
  return texto.length > maximo ? `${texto.slice(0, maximo - 1).trimEnd()}…` : texto
}

/**
 * Mismos colores que `PALETA_SERIES`, en hexadecimal, para el PDF (no admite variables CSS).
 * Deben coincidir con `styles/variables.css`.
 */
export const PALETA_SERIES_HEX = [
  '#00c9d8', // --hv-turquesa
  '#258fef', // --hv-blue-2
  '#42d879', // --hv-verde
  '#9551f5', // --hv-impacto
  '#f59e0b', // --hv-amber
  '#27d5c5', // --hv-agua-luz
  '#00a8e8', // --hv-azul-agua
  '#b1e2ee', // --hv-celeste-brillo
] as const

interface AlcanceIdentificado {
  alcanceId: number
  codigo: string | null
  nombre?: string | null
}

/** Número del alcance (1, 2, 3…) leído de su código o nombre reales: «ALCANCE-2», «Alcance 2». */
export function numeroAlcance(alcance: { codigo: string | null; nombre?: string | null }): number | null {
  for (const texto of [alcance.codigo, alcance.nombre]) {
    const coincidencia = texto?.trim().match(/(\d+)$/)
    if (coincidencia) return Number(coincidencia[1])
  }
  return null
}

/**
 * Posición fija en la paleta para un alcance: Alcance 1, 2 y 3 siempre ocupan
 * las tres primeras; cualquier otro alcance usa su id. Nunca depende del orden
 * de los datos, así que filtrar no cambia los colores.
 */
export function indiceColorAlcance(alcance: AlcanceIdentificado): number {
  const numero = numeroAlcance(alcance)
  if (numero !== null && numero >= 1 && numero <= 3) return numero - 1
  const restantes = PALETA_SERIES.length - 3
  return 3 + (Math.abs(alcance.alcanceId) % restantes)
}

export function colorAlcance(alcance: AlcanceIdentificado): string {
  return PALETA_SERIES[indiceColorAlcance(alcance)]
}

export function colorAlcanceHex(alcance: AlcanceIdentificado): string {
  return PALETA_SERIES_HEX[indiceColorAlcance(alcance)]
}

interface Seleccion {
  alcanceIds: number[]
  fuenteIds: number[]
  actividadOperativaIds: number[]
  categoriaEmisionIds: number[]
}

interface Disponibles {
  alcances: readonly { id: number }[]
  fuentes: readonly { id: number }[]
  actividadesOperativas: readonly { id: number }[]
  categoriasEmision: readonly { id: number }[]
}

function conservar(ids: number[], disponibles: readonly { id: number }[]): number[] {
  const validos = new Set(disponibles.map((item) => item.id))
  const resultado = ids.filter((id) => validos.has(id))
  return resultado.length === ids.length ? ids : resultado
}

/**
 * Quita de la selección los valores que ya no están entre las opciones recortadas
 * (por sede o periodos). Si nada cambia devuelve el mismo objeto, para no provocar
 * una consulta nueva.
 */
export function depurarSeleccion<T extends Seleccion>(seleccion: T, disponibles: Disponibles): T {
  const alcanceIds = conservar(seleccion.alcanceIds, disponibles.alcances)
  const fuenteIds = conservar(seleccion.fuenteIds, disponibles.fuentes)
  const actividadOperativaIds = conservar(seleccion.actividadOperativaIds, disponibles.actividadesOperativas)
  const categoriaEmisionIds = conservar(seleccion.categoriaEmisionIds, disponibles.categoriasEmision)
  if (
    alcanceIds === seleccion.alcanceIds &&
    fuenteIds === seleccion.fuenteIds &&
    actividadOperativaIds === seleccion.actividadOperativaIds &&
    categoriaEmisionIds === seleccion.categoriaEmisionIds
  ) {
    return seleccion
  }
  return { ...seleccion, alcanceIds, fuenteIds, actividadOperativaIds, categoriaEmisionIds }
}
