import { useId } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  colorSerie,
  formatoCantidad,
  formatoDecimal,
  formatoPorcentaje,
  recortar,
  UNIDAD_CARBONO,
} from '../estadisticasFormato'
import TooltipEmisiones from './TooltipEmisiones'

export const TIPOS_GRAFICA = [
  { valor: 'barras', etiqueta: 'Barras' },
  { valor: 'horizontal', etiqueta: 'Barras horizontales' },
  { valor: 'linea', etiqueta: 'Línea' },
  { valor: 'area', etiqueta: 'Área' },
  { valor: 'dona', etiqueta: 'Dona' },
  { valor: 'pastel', etiqueta: 'Pastel' },
] as const

export type TipoGrafica = (typeof TIPOS_GRAFICA)[number]['valor']

export const TIPOS_COMPARATIVA = [
  { valor: 'apiladas', etiqueta: 'Barras apiladas' },
  { valor: 'barras', etiqueta: 'Barras agrupadas' },
  { valor: 'linea', etiqueta: 'Línea' },
  { valor: 'area', etiqueta: 'Área' },
  { valor: 'dona', etiqueta: 'Dona' },
  { valor: 'pastel', etiqueta: 'Pastel' },
] as const

export type TipoComparativa = (typeof TIPOS_COMPARATIVA)[number]['valor']

export interface PuntoGrafica {
  clave: string
  nombre: string
  nombreCompleto?: string
  detalle?: string | null
  valor: number | null
  tCo2e?: string | null
  porcentaje?: number
  estado?: string
  color?: string
}

export interface SerieGrafica {
  clave: string
  nombre: string
  color: string
}

export interface FilaGrafica {
  nombre: string
  estado?: string
  valores: Record<string, number | null>
}

const TICK = { fill: 'var(--est-eje)', fontSize: 12 } as const
const REJILLA = 'var(--est-rejilla)'
const DURACION_ANIMACION = 650

function esCircular(tipo: string): boolean {
  return tipo === 'dona' || tipo === 'pastel'
}

function colorPunto(punto: PuntoGrafica, indice: number, circular: boolean, colorUnico?: string): string {
  if (punto.color) return punto.color
  if (!circular && colorUnico) return colorUnico
  return colorSerie(indice)
}

function LeyendaPuntos({ puntos, unidad }: { puntos: PuntoGrafica[]; unidad: string }) {
  return (
    <ul className="est-leyenda">
      {puntos.map((punto) => {
        const cantidad = formatoCantidad(punto.tCo2e ?? (punto.valor === null ? null : String(punto.valor)), unidad)
        return (
          <li key={punto.clave}>
            <span className="est-muestra" style={{ background: punto.color }} aria-hidden="true" />
            <span className="est-leyenda-nombre">{punto.nombreCompleto ?? punto.nombre}</span>
            <b>{typeof punto.porcentaje === 'number' ? formatoPorcentaje(punto.porcentaje) : cantidad}</b>
            {typeof punto.porcentaje === 'number' ? <small>{cantidad}</small> : null}
          </li>
        )
      })}
    </ul>
  )
}

function GraficaCircular({
  puntos,
  dona,
  totalCentro,
  unidad,
  animar,
}: {
  puntos: PuntoGrafica[]
  dona: boolean
  totalCentro?: string | null
  unidad: string
  animar: boolean
}) {
  const visibles = puntos.filter((punto) => punto.valor !== null && punto.valor > 0)
  if (!visibles.length) {
    return <p className="est-vacio">Sin valores para esta gráfica.</p>
  }
  const total =
    totalCentro ??
    formatoDecimal(String(visibles.reduce((suma, punto) => suma + (punto.valor ?? 0), 0)))

  return (
    <div className="est-dona">
      <div className="est-dona-grafica">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={visibles}
              dataKey="valor"
              nameKey="nombre"
              innerRadius={dona ? '62%' : 0}
              outerRadius="92%"
              paddingAngle={visibles.length > 1 ? 3 : 0}
              cornerRadius={dona ? 6 : 2}
              stroke="none"
              isAnimationActive={animar}
              animationDuration={DURACION_ANIMACION}
            >
              {visibles.map((punto) => (
                <Cell key={punto.clave} fill={punto.color} />
              ))}
            </Pie>
            <Tooltip content={<TooltipEmisiones unidad={unidad} />} />
          </PieChart>
        </ResponsiveContainer>
        {dona ? (
          <div className="est-dona-centro" aria-hidden="true">
            <b>{total}</b>
            <span>{unidad}</span>
          </div>
        ) : null}
      </div>
      <LeyendaPuntos puntos={visibles} unidad={unidad} />
    </div>
  )
}

/** Una serie (evolución, fuentes, actividades, categorías, distribución). */
export function GraficaDinamica({
  puntos,
  tipo,
  color,
  totalCentro,
  ariaLabel,
  unidad = UNIDAD_CARBONO,
  nombreSerie = 'Emisiones',
  animar = false,
}: {
  puntos: PuntoGrafica[]
  tipo: TipoGrafica
  color?: string
  totalCentro?: string | null
  ariaLabel?: string
  unidad?: string
  nombreSerie?: string
  animar?: boolean
}) {
  const gradiente = useId().replace(/:/g, '')
  const circular = esCircular(tipo)
  const preparados = puntos.map((punto, indice) => {
    const tono = colorPunto(punto, indice, circular, color)
    return {
      ...punto,
      color: tono,
      nombreEje: recortar(punto.nombreCompleto ?? punto.nombre, tipo === 'horizontal' ? 28 : 16),
      nombreCompleto: punto.nombreCompleto ?? punto.nombre,
    }
  })

  if (circular) {
    return (
      <div role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel}>
        <GraficaCircular
          puntos={preparados}
          dona={tipo === 'dona'}
          totalCentro={totalCentro}
          unidad={unidad}
          animar={animar}
        />
      </div>
    )
  }

  const inclinar = tipo === 'barras' && preparados.some((punto) => punto.nombreEje.length > 12)
  const alto = Math.max(200, preparados.length * 42 + 28)
  const tooltip = <TooltipEmisiones unidad={unidad} />
  const ejes =
    tipo === 'horizontal'
      ? [
          <CartesianGrid key="rejilla" stroke={REJILLA} vertical horizontal={false} />,
          <XAxis key="x" type="number" tickFormatter={(valor) => formatoDecimal(String(valor))} tick={TICK} tickLine={false} axisLine={false} />,
          <YAxis key="y" type="category" dataKey="nombreEje" width={168} tick={{ ...TICK, fontSize: 11 }} tickLine={false} axisLine={false} />,
          <Tooltip key="tooltip" content={tooltip} cursor={{ fill: 'var(--est-cursor)' }} />,
        ]
      : [
          <CartesianGrid key="rejilla" stroke={REJILLA} vertical={false} />,
          <XAxis
            key="x"
            dataKey="nombreEje"
            interval={0}
            angle={inclinar ? -28 : 0}
            textAnchor={inclinar ? 'end' : 'middle'}
            height={inclinar ? 64 : 30}
            tick={{ ...TICK, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />,
          <YAxis key="y" tickFormatter={(valor) => formatoDecimal(String(valor))} tick={TICK} tickLine={false} axisLine={false} width={56} />,
          <Tooltip key="tooltip" content={tooltip} cursor={{ fill: 'var(--est-cursor)' }} />,
        ]
  const trazo = color ?? preparados[0]?.color ?? colorSerie(0)

  return (
    <div
      className={`est-grafica ${tipo === 'horizontal' ? 'est-grafica--horizontal' : ''}`}
      style={tipo === 'horizontal' ? { height: alto } : undefined}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
    >
      <ResponsiveContainer width="100%" height="100%">
        {tipo === 'linea' ? (
          <LineChart data={preparados} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            {ejes}
            <Line
              type="monotone"
              dataKey="valor"
              name={nombreSerie}
              stroke={trazo}
              strokeWidth={2.6}
              connectNulls={false}
              dot={{ r: 4, strokeWidth: 0 }}
              activeDot={{ r: 6, strokeWidth: 0 }}
              isAnimationActive={animar}
              animationDuration={DURACION_ANIMACION}
            />
          </LineChart>
        ) : tipo === 'area' ? (
          <AreaChart data={preparados} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            <defs>
              <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={trazo} stopOpacity={0.3} />
                <stop offset="100%" stopColor={trazo} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            {ejes}
            <Area
              type="monotone"
              dataKey="valor"
              name={nombreSerie}
              stroke={trazo}
              strokeWidth={2.6}
              fill={`url(#${gradiente})`}
              connectNulls={false}
              dot={{ r: 4, strokeWidth: 0 }}
              activeDot={{ r: 6, strokeWidth: 0 }}
              isAnimationActive={animar}
              animationDuration={DURACION_ANIMACION}
            />
          </AreaChart>
        ) : (
          <BarChart
            data={preparados}
            layout={tipo === 'horizontal' ? 'vertical' : 'horizontal'}
            margin={tipo === 'horizontal' ? { top: 4, right: 16, left: 4, bottom: 4 } : { top: 10, right: 12, left: 0, bottom: 4 }}
          >
            {ejes}
            <Bar
              dataKey="valor"
              name={nombreSerie}
              radius={tipo === 'horizontal' ? [0, 8, 8, 0] : [8, 8, 0, 0]}
              maxBarSize={tipo === 'horizontal' ? 22 : 48}
              isAnimationActive={animar}
              animationDuration={DURACION_ANIMACION}
            >
              {preparados.map((punto) => (
                <Cell key={punto.clave} fill={punto.color} />
              ))}
            </Bar>
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

function filasComparativa(filas: FilaGrafica[], series: SerieGrafica[]) {
  return filas.map((fila) => {
    const plana: Record<string, string | number | null> = {
      nombre: fila.nombre,
      nombreCompleto: fila.nombre,
      nombreEje: recortar(fila.nombre, 16),
      estado: fila.estado ?? null,
    }
    for (const serie of series) plana[serie.clave] = fila.valores[serie.clave] ?? null
    return plana
  })
}

function sumarSerie(filas: FilaGrafica[], clave: string): number | null {
  let total = 0
  let alguno = false
  for (const fila of filas) {
    const valor = fila.valores[clave]
    if (valor === null || valor === undefined) continue
    total += valor
    alguno = true
  }
  return alguno ? total : null
}

/** Varias series (alcances por periodo): apiladas, agrupadas, línea, área o circular. */
export function GraficaComparativa({
  filas,
  series,
  tipo,
  ariaLabel,
  unidad = UNIDAD_CARBONO,
  animar = false,
}: {
  filas: FilaGrafica[]
  series: SerieGrafica[]
  tipo: TipoComparativa
  ariaLabel?: string
  unidad?: string
  animar?: boolean
}) {
  if (esCircular(tipo)) {
    const puntos: PuntoGrafica[] = series.map((serie) => {
      const valor = sumarSerie(filas, serie.clave)
      return {
        clave: serie.clave,
        nombre: serie.nombre,
        valor,
        tCo2e: valor === null ? null : String(valor),
        color: serie.color,
      }
    })
    return (
      <div role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel}>
        <GraficaCircular puntos={puntos} dona={tipo === 'dona'} unidad={unidad} animar={animar} />
      </div>
    )
  }

  const datos = filasComparativa(filas, series)
  const inclinar = (tipo === 'barras' || tipo === 'apiladas') && datos.some((fila) => String(fila.nombre).length > 12)
  const ejes = [
    <CartesianGrid key="rejilla" stroke={REJILLA} vertical={false} />,
    <XAxis
      key="x"
      dataKey="nombreEje"
      interval={0}
      angle={inclinar ? -28 : 0}
      textAnchor={inclinar ? 'end' : 'middle'}
      height={inclinar ? 64 : 30}
      tick={{ ...TICK, fontSize: 11 }}
      tickLine={false}
      axisLine={false}
    />,
    <YAxis key="y" tickFormatter={(valor) => formatoDecimal(String(valor))} tick={TICK} tickLine={false} axisLine={false} width={56} />,
    <Tooltip key="tooltip" content={<TooltipEmisiones unidad={unidad} />} cursor={{ fill: 'var(--est-cursor)' }} />,
    <Legend key="leyenda" wrapperStyle={{ fontSize: 12 }} iconType="circle" />,
  ]

  return (
    <div className="est-grafica" role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        {tipo === 'linea' ? (
          <LineChart data={datos} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            {ejes}
            {series.map((serie) => (
              <Line
                key={serie.clave}
                type="monotone"
                dataKey={serie.clave}
                name={serie.nombre}
                stroke={serie.color}
                strokeWidth={2.4}
                connectNulls={false}
                dot={{ r: 3, strokeWidth: 0, fill: serie.color }}
                isAnimationActive={animar}
                animationDuration={DURACION_ANIMACION}
              />
            ))}
          </LineChart>
        ) : tipo === 'area' ? (
          <AreaChart data={datos} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            {ejes}
            {series.map((serie) => (
              <Area
                key={serie.clave}
                type="monotone"
                dataKey={serie.clave}
                name={serie.nombre}
                stroke={serie.color}
                fill={serie.color}
                fillOpacity={0.28}
                stackId="comparativa"
                strokeWidth={2}
                connectNulls={false}
                isAnimationActive={animar}
                animationDuration={DURACION_ANIMACION}
              />
            ))}
          </AreaChart>
        ) : (
          <BarChart data={datos} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            {ejes}
            {series.map((serie) => (
              <Bar
                key={serie.clave}
                dataKey={serie.clave}
                name={serie.nombre}
                fill={serie.color}
                stackId={tipo === 'apiladas' ? 'comparativa' : undefined}
                maxBarSize={tipo === 'apiladas' ? 56 : 28}
                isAnimationActive={animar}
                animationDuration={DURACION_ANIMACION}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
