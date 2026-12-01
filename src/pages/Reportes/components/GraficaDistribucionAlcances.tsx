import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { PieChart as IconoDona } from 'lucide-react'
import type { GrupoAlcance } from '../../../services/estadisticasCarbonoService'
import { colorAlcance, etiquetaAlcance, formatoDecimal, formatoPorcentaje, formatoToneladas } from '../estadisticasFormato'
import PanelEstadistica from './PanelEstadistica'
import TooltipEmisiones from './TooltipEmisiones'

/** Dona: participación de cada alcance en el total filtrado. */
export default function GraficaDistribucionAlcances({
  alcances,
  totalTCo2e,
  cargando,
}: {
  alcances: GrupoAlcance[]
  totalTCo2e: string | null
  cargando: boolean
}) {
  const datos = alcances.map((alcance) => ({
    nombre: etiquetaAlcance(alcance),
    color: colorAlcance(alcance),
    valor: Number(alcance.tCo2e),
    tCo2e: alcance.tCo2e,
    porcentaje: alcance.porcentaje,
  }))

  return (
    <PanelEstadistica
      id="est-distribucion"
      titulo="Distribución por alcances"
      descripcion="Participación de cada alcance en el total filtrado."
      icono={IconoDona}
      cargando={cargando}
      vacio={datos.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por alcance.'}
    >
      <div className="est-dona">
        <div className="est-dona-grafica">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={datos}
                dataKey="valor"
                nameKey="nombre"
                innerRadius="62%"
                outerRadius="92%"
                paddingAngle={datos.length > 1 ? 3 : 0}
                cornerRadius={6}
                stroke="none"
                isAnimationActive={false}
              >
                {datos.map((dato) => (
                  <Cell key={dato.nombre} fill={dato.color} />
                ))}
              </Pie>
              <Tooltip content={<TooltipEmisiones />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="est-dona-centro" aria-hidden="true">
            <b>{formatoDecimal(totalTCo2e)}</b>
            <span>t CO₂e</span>
          </div>
        </div>
        <ul className="est-leyenda">
          {datos.map((dato) => (
            <li key={dato.nombre}>
              <span className="est-muestra" style={{ background: dato.color }} aria-hidden="true" />
              <span className="est-leyenda-nombre">{dato.nombre}</span>
              <b>{formatoPorcentaje(dato.porcentaje)}</b>
              <small>{formatoToneladas(dato.tCo2e)}</small>
            </li>
          ))}
        </ul>
      </div>
    </PanelEstadistica>
  )
}
