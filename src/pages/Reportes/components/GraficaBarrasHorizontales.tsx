import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatoDecimal, recortar } from '../estadisticasFormato'
import TooltipEmisiones from './TooltipEmisiones'

export interface BarraHorizontal {
  clave: string
  nombre: string
  detalle: string | null
  tCo2e: string
  porcentaje: number
}

/** Barras horizontales reutilizadas por actividades operativas y categorías de emisión. */
export default function GraficaBarrasHorizontales({
  barras,
  color,
  nombreSerie,
}: {
  barras: BarraHorizontal[]
  color: string
  nombreSerie: string
}) {
  const datos = barras.map((barra) => ({
    clave: barra.clave,
    nombre: recortar(barra.nombre, 24),
    nombreCompleto: barra.nombre,
    detalle: barra.detalle,
    valor: Number(barra.tCo2e),
    tCo2e: barra.tCo2e,
    porcentaje: barra.porcentaje,
  }))
  const alto = Math.max(160, datos.length * 40 + 40)

  return (
    <div className="est-grafica est-grafica--horizontal" style={{ height: alto }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 18, left: 4, bottom: 4 }}>
          <CartesianGrid stroke="var(--est-rejilla)" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(valor) => formatoDecimal(String(valor))}
            tick={{ fill: 'var(--est-eje)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="nombre"
            width={160}
            tick={{ fill: 'var(--est-eje)', fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<TooltipEmisiones />} cursor={{ fill: 'var(--est-cursor)' }} />
          <Bar
            dataKey="valor"
            name={nombreSerie}
            fill={color}
            radius={[0, 8, 8, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
