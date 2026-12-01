import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3 } from 'lucide-react'
import type { GrupoAlcance, PuntoEvolucion } from '../../../services/estadisticasCarbonoService'
import { claveAlcance, colorAlcance, etiquetaAlcance, filasAlcancesPorPeriodo, formatoDecimal } from '../estadisticasFormato'
import PanelEstadistica from './PanelEstadistica'
import TooltipEmisiones from './TooltipEmisiones'

/** Barras apiladas: emisiones de cada alcance en cada periodo. */
export default function GraficaAlcancesPeriodo({
  puntos,
  alcances,
  cargando,
}: {
  puntos: PuntoEvolucion[]
  alcances: GrupoAlcance[]
  cargando: boolean
}) {
  const filas = filasAlcancesPorPeriodo(puntos).map((fila) => ({ ...fila, nombre: fila.periodo }))
  const hayDatos = puntos.some((punto) => punto.estado === 'CON_RESULTADOS')

  return (
    <PanelEstadistica
      id="est-alcances-periodo"
      titulo="Alcances por periodo"
      descripcion="Comparación de los alcances 1, 2 y 3 en t CO₂e."
      icono={BarChart3}
      cargando={cargando}
      vacio={hayDatos ? null : cargando ? 'Cargando datos…' : 'No hay resultados para comparar entre periodos.'}
    >
      <div className="est-grafica">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={filas} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="var(--est-rejilla)" vertical={false} />
            <XAxis dataKey="periodo" tick={{ fill: 'var(--est-eje)', fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis
              tickFormatter={(valor) => formatoDecimal(String(valor))}
              tick={{ fill: 'var(--est-eje)', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip content={<TooltipEmisiones />} cursor={{ fill: 'var(--est-cursor)' }} />
            <Legend wrapperStyle={{ fontSize: 12 }} iconType="circle" />
            {alcances.map((alcance) => (
              <Bar
                key={alcance.alcanceId}
                dataKey={claveAlcance(alcance.alcanceId)}
                name={etiquetaAlcance(alcance)}
                stackId="alcances"
                fill={colorAlcance(alcance)}
                maxBarSize={56}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </PanelEstadistica>
  )
}
