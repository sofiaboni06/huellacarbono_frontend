import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { TrendingUp } from 'lucide-react'
import type { PuntoEvolucion } from '../../../services/estadisticasCarbonoService'
import { aNumeroGrafica, etiquetaEstadoPeriodo, formatoDecimal } from '../estadisticasFormato'
import PanelEstadistica from './PanelEstadistica'
import TooltipEmisiones from './TooltipEmisiones'

const COLOR = 'var(--hv-turquesa)'

/** Evolución de las emisiones (t CO2e) del cálculo vigente de cada periodo. */
export default function GraficaEvolucionEmisiones({
  puntos,
  cargando,
}: {
  puntos: PuntoEvolucion[]
  cargando: boolean
}) {
  const datos = puntos.map((punto) => ({
    nombre: punto.periodo,
    valor: aNumeroGrafica(punto.tCo2e),
    tCo2e: punto.tCo2e,
    estado: punto.estado,
  }))
  const conValor = datos.filter((punto) => punto.valor !== null)
  const sinValor = puntos.filter((punto) => punto.estado !== 'CON_RESULTADOS')

  return (
    <PanelEstadistica
      id="est-evolucion"
      titulo="Evolución de emisiones"
      descripcion="t CO₂e del cálculo vigente de cada periodo."
      icono={TrendingUp}
      cargando={cargando}
      className="est-panel--ancho"
      vacio={
        cargando && !puntos.length
          ? 'Cargando datos…'
          : conValor.length
            ? null
            : 'No hay resultados calculados para los filtros seleccionados.'
      }
    >
      <div className="est-grafica" role="img" aria-label={`Evolución de emisiones: ${conValor.map((p) => `${p.nombre} ${formatoDecimal(p.tCo2e)} t CO2e`).join('; ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={datos} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="est-area-carbono" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLOR} stopOpacity={0.3} />
                <stop offset="100%" stopColor={COLOR} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--est-rejilla)" vertical={false} />
            <XAxis dataKey="nombre" tick={{ fill: 'var(--est-eje)', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis
              tickFormatter={(valor) => formatoDecimal(String(valor))}
              tick={{ fill: 'var(--est-eje)', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={56}
              label={{ value: 't CO₂e', angle: -90, position: 'insideLeft', fill: 'var(--est-texto-2)', fontSize: 11 }}
            />
            <Tooltip content={<TooltipEmisiones />} />
            <Area
              type="monotone"
              dataKey="valor"
              name="Emisiones"
              stroke={COLOR}
              strokeWidth={2.6}
              fill="url(#est-area-carbono)"
              connectNulls={false}
              dot={{ r: 4, strokeWidth: 0, fill: COLOR }}
              activeDot={{ r: 6, strokeWidth: 0, fill: COLOR }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      {sinValor.length ? (
        <ul className="est-estados" aria-label="Periodos sin valor">
          {sinValor.map((punto) => (
            <li key={punto.periodoId} className={`est-estado est-estado--${punto.estado.toLowerCase()}`}>
              <b>{punto.periodo}</b> {etiquetaEstadoPeriodo(punto.estado)}
            </li>
          ))}
        </ul>
      ) : null}
    </PanelEstadistica>
  )
}
