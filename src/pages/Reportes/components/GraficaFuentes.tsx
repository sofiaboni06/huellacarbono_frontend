import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Factory } from 'lucide-react'
import type { GrupoFuente } from '../../../services/estadisticasCarbonoService'
import { colorSerie, formatoDecimal, recortar } from '../estadisticasFormato'
import PanelEstadistica from './PanelEstadistica'
import TooltipEmisiones from './TooltipEmisiones'

const MAXIMO = 10

/** Barras: emisiones por fuente de emisión (las de mayor aporte primero). */
export default function GraficaFuentes({ fuentes, cargando }: { fuentes: GrupoFuente[]; cargando: boolean }) {
  const visibles = fuentes.slice(0, MAXIMO)
  const datos = visibles.map((fuente) => ({
    nombre: recortar(fuente.nombre, 16),
    nombreCompleto: fuente.nombre,
    detalle: fuente.categoria,
    valor: Number(fuente.tCo2e),
    tCo2e: fuente.tCo2e,
    porcentaje: fuente.porcentaje,
  }))

  return (
    <PanelEstadistica
      id="est-fuentes"
      titulo="Emisiones por fuente"
      descripcion={
        fuentes.length > MAXIMO
          ? `Las ${MAXIMO} fuentes de mayor aporte de ${fuentes.length}; la tabla tiene el detalle completo.`
          : 't CO₂e por fuente de emisión.'
      }
      icono={Factory}
      cargando={cargando}
      vacio={datos.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por fuente de emisión.'}
    >
      <div className="est-grafica">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} margin={{ top: 10, right: 12, left: 0, bottom: 8 }}>
            <CartesianGrid stroke="var(--est-rejilla)" vertical={false} />
            <XAxis
              dataKey="nombre"
              interval={0}
              angle={datos.length > 4 ? -28 : 0}
              textAnchor={datos.length > 4 ? 'end' : 'middle'}
              height={datos.length > 4 ? 64 : 30}
              tick={{ fill: 'var(--est-eje)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickFormatter={(valor) => formatoDecimal(String(valor))}
              tick={{ fill: 'var(--est-eje)', fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={56}
            />
            <Tooltip content={<TooltipEmisiones />} cursor={{ fill: 'var(--est-cursor)' }} />
            <Bar dataKey="valor" name="Emisiones" radius={[8, 8, 0, 0]} maxBarSize={48} isAnimationActive={false}>
              {datos.map((dato, indice) => (
                <Cell key={`${dato.nombreCompleto}-${indice}`} fill={colorSerie(indice)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </PanelEstadistica>
  )
}
