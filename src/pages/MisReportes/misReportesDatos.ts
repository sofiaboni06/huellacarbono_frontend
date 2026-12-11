/**
 * Agregados de «Mis reportes». Trabajan solo sobre lo que la API devolvió al
 * usuario: el backend ya limita los cálculos a sus organizaciones autorizadas,
 * aquí no se amplía ni se mezcla nada de otros tenants.
 */
import type { CalculoCarbono, GrupoEmision } from '../../services/calculosService'
import type { CalculoHidrico } from '../../types/hidricosCalculo'

export interface PuntoReporte {
  clave: string
  nombre: string
  nombreCompleto?: string
  detalle?: string | null
  valor: number | null
  tCo2e?: string | null
  porcentaje?: number
  color?: string
}

export interface SerieReporte {
  clave: string
  nombre: string
  color: string
}

export interface FilaReporte {
  nombre: string
  valores: Record<string, number | null>
}

export interface ResumenReporte {
  cantidad: number
  total: number | null
  promedio: number | null
  ultimo: number | null
  fechaUltimo: string | null
  /** Variación porcentual del último cálculo frente al anterior. */
  variacion: number | null
  organizaciones: number
}

export interface FiltrosReporte {
  organizacionId: string
  periodoId: string
  estado: string
}

export const FILTROS_VACIOS: FiltrosReporte = { organizacionId: '', periodoId: '', estado: '' }

interface CalculoBase {
  id: string
  organizacionId: string
  organizacionNombre: string
  periodoId: string
  periodoNombre: string
  estado: string
  fechaCalculo: string | null
}

export interface OpcionFiltro {
  valor: string
  etiqueta: string
}

export const COLORES_AGUA = {
  azul: '#1677f2',
  verde: '#22a35a',
  gris: '#7f93a8',
} as const

export function aNumero(texto: string | number | null | undefined): number | null {
  if (texto === null || texto === undefined || texto === '') return null
  const valor = typeof texto === 'number' ? texto : Number(texto)
  return Number.isFinite(valor) ? valor : null
}

function marcaTiempo(fecha: string | null): number {
  if (!fecha) return 0
  const tiempo = new Date(fecha).getTime()
  return Number.isFinite(tiempo) ? tiempo : 0
}

/** Del más antiguo al más reciente; los empates conservan el id como orden. */
export function ordenarCronologico<T extends CalculoBase>(lista: T[]): T[] {
  return [...lista].sort(
    (a, b) => marcaTiempo(a.fechaCalculo) - marcaTiempo(b.fechaCalculo) || Number(a.id) - Number(b.id),
  )
}

export function filtrarCalculos<T extends CalculoBase>(lista: T[], filtros: FiltrosReporte): T[] {
  return lista.filter(
    (calculo) =>
      (!filtros.organizacionId || calculo.organizacionId === filtros.organizacionId) &&
      (!filtros.periodoId || calculo.periodoId === filtros.periodoId) &&
      (!filtros.estado || calculo.estado === filtros.estado),
  )
}

function opcionesUnicas(pares: [string, string][]): OpcionFiltro[] {
  const mapa = new Map<string, string>()
  for (const [valor, etiqueta] of pares) if (valor && !mapa.has(valor)) mapa.set(valor, etiqueta || valor)
  return [...mapa.entries()]
    .map(([valor, etiqueta]) => ({ valor, etiqueta }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'))
}

/** Opciones de los filtros, sacadas de los cálculos que el usuario ya puede ver. */
export function opcionesFiltros<T extends CalculoBase>(lista: T[], organizacionId = '') {
  const deOrganizacion = organizacionId ? lista.filter((c) => c.organizacionId === organizacionId) : lista
  return {
    organizaciones: opcionesUnicas(lista.map((c) => [c.organizacionId, c.organizacionNombre])),
    periodos: opcionesUnicas(deOrganizacion.map((c) => [c.periodoId, c.periodoNombre])),
    estados: opcionesUnicas(lista.map((c) => [c.estado, etiquetaEstado(c.estado)])),
  }
}

const ESTADOS: Record<string, string> = {
  CALCULADO: 'Calculado',
  APROBADO: 'Aprobado',
  BORRADOR: 'Borrador',
  ANULADO: 'Anulado',
  REEMPLAZADO: 'Reemplazado',
  HISTORICO: 'Histórico',
}

export function etiquetaEstado(estado: string): string {
  return ESTADOS[estado] ?? estado.charAt(0) + estado.slice(1).toLowerCase().replace(/_/g, ' ')
}

function resumir<T extends CalculoBase>(lista: T[], valor: (calculo: T) => number | null): ResumenReporte {
  const ordenados = ordenarCronologico(lista)
  const valores = ordenados.map(valor)
  const conValor = valores.filter((v): v is number => v !== null)
  const total = conValor.length ? conValor.reduce((suma, v) => suma + v, 0) : null
  const ultimo = valores.at(-1) ?? null
  const previo = valores.length > 1 ? valores.at(-2) ?? null : null
  return {
    cantidad: lista.length,
    total,
    promedio: total === null ? null : total / conValor.length,
    ultimo,
    fechaUltimo: ordenados.at(-1)?.fechaCalculo ?? null,
    variacion: ultimo !== null && previo !== null && previo !== 0 ? ((ultimo - previo) / previo) * 100 : null,
    organizaciones: new Set(lista.map((c) => c.organizacionId)).size,
  }
}

function fechaCorta(fecha: string | null): string {
  if (!fecha) return ''
  const dia = new Date(fecha)
  if (!Number.isFinite(dia.getTime())) return ''
  return dia.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })
}

/** Un punto por cálculo; si un periodo se repite se distingue con la fecha. */
function evolucion<T extends CalculoBase>(lista: T[], valor: (calculo: T) => number | null): PuntoReporte[] {
  const ordenados = ordenarCronologico(lista)
  const repetidos = new Map<string, number>()
  for (const c of ordenados) repetidos.set(c.periodoNombre, (repetidos.get(c.periodoNombre) ?? 0) + 1)
  return ordenados.map((calculo) => {
    const periodo = calculo.periodoNombre || `Cálculo ${calculo.id}`
    const nombre = (repetidos.get(calculo.periodoNombre) ?? 0) > 1 ? `${periodo} · ${fechaCorta(calculo.fechaCalculo)}` : periodo
    const cantidad = valor(calculo)
    return {
      clave: calculo.id,
      nombre,
      detalle: `${calculo.organizacionNombre} · ${etiquetaEstado(calculo.estado)} · ${fechaCorta(calculo.fechaCalculo)}`,
      valor: cantidad,
      tCo2e: cantidad === null ? null : String(cantidad),
    }
  })
}

function conPorcentajes(mapa: Map<string, number>, limite?: number): PuntoReporte[] {
  const total = [...mapa.values()].reduce((suma, v) => suma + v, 0)
  const ordenados = [...mapa.entries()].sort((a, b) => b[1] - a[1])
  let filas = ordenados
  if (limite && ordenados.length > limite) {
    const resto = ordenados.slice(limite - 1).reduce((suma, [, v]) => suma + v, 0)
    filas = [...ordenados.slice(0, limite - 1), ['Otras', resto]]
  }
  return filas.map(([nombre, valor]) => ({
    clave: nombre,
    nombre,
    valor,
    tCo2e: String(valor),
    porcentaje: total > 0 ? (valor / total) * 100 : 0,
  }))
}

/* --------------------------------- Carbono -------------------------------- */

export function toneladasCalculo(calculo: CalculoCarbono): number | null {
  return aNumero(calculo.toneladasCo2e)
}

/** Factor para llevar los grupos (en la unidad del resultado) a toneladas. */
function factorToneladas(calculo: CalculoCarbono): number | null {
  const toneladas = aNumero(calculo.toneladasCo2e)
  const total = aNumero(calculo.totalCo2e)
  if (toneladas === null || total === null || total === 0) return null
  return toneladas / total
}

export type DimensionCarbono = 'porAlcance' | 'porFuente' | 'porActividad' | 'porSubcategoria' | 'porGas'

export const DIMENSIONES_CARBONO: { valor: DimensionCarbono; etiqueta: string }[] = [
  { valor: 'porAlcance', etiqueta: 'Alcance' },
  { valor: 'porFuente', etiqueta: 'Fuente' },
  { valor: 'porActividad', etiqueta: 'Actividad' },
  { valor: 'porSubcategoria', etiqueta: 'Subcategoría' },
  { valor: 'porGas', etiqueta: 'Gas' },
]

export function resumenCarbono(lista: CalculoCarbono[]): ResumenReporte {
  return resumir(lista, toneladasCalculo)
}

export function evolucionCarbono(lista: CalculoCarbono[]): PuntoReporte[] {
  return evolucion(lista, toneladasCalculo)
}

function gruposEnToneladas(calculo: CalculoCarbono, dimension: DimensionCarbono): [string, number][] {
  const factor = factorToneladas(calculo)
  if (factor === null) return []
  const grupos: GrupoEmision[] = calculo[dimension] ?? []
  return grupos
    .map((grupo): [string, number | null] => [grupo.nombre || 'Sin clasificar', aNumero(grupo.valorCo2e)])
    .filter((par): par is [string, number] => par[1] !== null)
    .map(([nombre, valor]) => [nombre, valor * factor])
}

/** Suma un desglose (alcance, fuente…) de varios cálculos, en t CO₂e. */
export function agruparCarbono(lista: CalculoCarbono[], dimension: DimensionCarbono, limite?: number): PuntoReporte[] {
  const mapa = new Map<string, number>()
  for (const calculo of lista) {
    for (const [nombre, valor] of gruposEnToneladas(calculo, dimension)) {
      mapa.set(nombre, (mapa.get(nombre) ?? 0) + valor)
    }
  }
  return conPorcentajes(mapa, limite)
}

/** Alcances por cálculo, para la comparativa apilada. */
export function comparativaAlcances(lista: CalculoCarbono[], colores: (indice: number) => string) {
  const ordenados = ordenarCronologico(lista)
  const nombres = new Set<string>()
  const filas: FilaReporte[] = ordenados.map((calculo) => {
    const valores: Record<string, number | null> = {}
    for (const [nombre, valor] of gruposEnToneladas(calculo, 'porAlcance')) {
      nombres.add(nombre)
      valores[nombre] = (valores[nombre] ?? 0) + valor
    }
    return { nombre: calculo.periodoNombre || `Cálculo ${calculo.id}`, valores }
  })
  const series: SerieReporte[] = [...nombres]
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
    .map((nombre, indice) => ({ clave: nombre, nombre, color: colores(indice) }))
  return { filas, series }
}

/* --------------------------------- Hídrica -------------------------------- */

export function totalHidrico(calculo: CalculoHidrico): number | null {
  return aNumero(calculo.totalHuella)
}

export function unidadHidrica(lista: CalculoHidrico[]): string {
  return lista.find((c) => c.unidadResultadoSimbolo)?.unidadResultadoSimbolo ?? 'm³'
}

export function resumenHidrico(lista: CalculoHidrico[]): ResumenReporte {
  return resumir(lista, totalHidrico)
}

export function evolucionHidrica(lista: CalculoHidrico[]): PuntoReporte[] {
  return evolucion(lista, totalHidrico)
}

const COMPONENTES_AGUA = [
  { clave: 'azul', nombre: 'Agua azul', campo: 'totalAzul' },
  { clave: 'verde', nombre: 'Agua verde', campo: 'totalVerde' },
  { clave: 'gris', nombre: 'Agua gris', campo: 'totalGris' },
] as const

export const SERIES_AGUA: SerieReporte[] = COMPONENTES_AGUA.map((c) => ({
  clave: c.clave,
  nombre: c.nombre,
  color: COLORES_AGUA[c.clave],
}))

/** Azul, verde y gris sumados sobre los cálculos filtrados. */
export function composicionHidrica(lista: CalculoHidrico[]): PuntoReporte[] {
  const sumas = COMPONENTES_AGUA.map((componente) => {
    const valores = lista.map((c) => aNumero(c[componente.campo])).filter((v): v is number => v !== null)
    return { ...componente, valor: valores.length ? valores.reduce((s, v) => s + v, 0) : null }
  })
  const total = sumas.reduce((s, c) => s + (c.valor ?? 0), 0)
  return sumas.map((c) => ({
    clave: c.clave,
    nombre: c.nombre,
    valor: c.valor,
    tCo2e: c.valor === null ? null : String(c.valor),
    porcentaje: total > 0 && c.valor !== null ? (c.valor / total) * 100 : undefined,
    color: COLORES_AGUA[c.clave],
  }))
}

export function composicionPorCalculo(lista: CalculoHidrico[]): FilaReporte[] {
  return ordenarCronologico(lista).map((calculo) => ({
    nombre: calculo.periodoNombre || `Cálculo ${calculo.id}`,
    valores: Object.fromEntries(COMPONENTES_AGUA.map((c) => [c.clave, aNumero(calculo[c.campo])])),
  }))
}

/** Huella por sede; los cálculos de toda la organización van aparte. */
export function hidricaPorSede(lista: CalculoHidrico[], limite?: number): PuntoReporte[] {
  const mapa = new Map<string, number>()
  for (const calculo of lista) {
    const valor = totalHidrico(calculo)
    if (valor === null) continue
    const nombre = calculo.sedeNombre || (calculo.ambito === 'ORGANIZACION' ? 'Toda la organización' : 'Sin sede')
    mapa.set(nombre, (mapa.get(nombre) ?? 0) + valor)
  }
  return conPorcentajes(mapa, limite)
}

/** Resultados de un cálculo hídrico agrupados por componente. */
export function resultadosPorComponente(calculo: CalculoHidrico): PuntoReporte[] {
  const mapa = new Map<string, number>()
  for (const linea of calculo.resultados) {
    const valor = aNumero(linea.valor)
    if (valor === null) continue
    const nombre = linea.componenteNombre || linea.componenteCodigo || linea.modalidad || 'Sin componente'
    mapa.set(nombre, (mapa.get(nombre) ?? 0) + valor)
  }
  return conPorcentajes(mapa)
}

/* ---------------------------------- CSV ----------------------------------- */

export function aCsv(encabezados: string[], filas: (string | number | null)[][]): string {
  const celda = (valor: string | number | null) => {
    const texto = valor === null ? '' : String(valor)
    return /[";\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
  }
  return [encabezados, ...filas].map((fila) => fila.map(celda).join(';')).join('\n')
}
