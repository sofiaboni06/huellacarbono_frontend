import { CalendarDays, Leaf, PieChart, TrendingDown, TrendingUp, Factory } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { EstadisticasCarbono } from '../../../services/estadisticasCarbonoService'
import {
  etiquetaAlcance,
  formatoDecimal,
  formatoPorcentaje,
  formatoToneladas,
  formatoVariacion,
  SIN_DATO,
} from '../estadisticasFormato'

interface Tarjeta {
  clave: string
  titulo: string
  valor: string
  detalle: string
  Icono: LucideIcon
  acento: 'verde' | 'azul' | 'morado' | 'turquesa'
}

/** Tarjetas KPI. Sin resultados muestran «—», nunca un cero inventado. */
export default function IndicadoresCarbono({
  datos,
  cargando,
}: {
  datos: EstadisticasCarbono | null
  cargando: boolean
}) {
  const indicadores = datos?.indicadores
  const principal = datos?.porAlcance.reduce<EstadisticasCarbono['porAlcance'][number] | null>(
    (mayor, alcance) => (!mayor || alcance.porcentaje > mayor.porcentaje ? alcance : mayor),
    null,
  )
  const variacion = indicadores?.variacionUltimoPeriodoPct ?? null

  const tarjetas: Tarjeta[] = [
    {
      clave: 'total',
      titulo: 'Emisiones totales',
      valor: cargando && !datos ? '…' : formatoToneladas(indicadores?.totalTCo2e),
      detalle: indicadores?.totalKgCo2e
        ? `${formatoDecimal(indicadores.totalKgCo2e)} ${datos?.unidad.base ?? 'kg CO₂e'}`
        : 'Sin resultados para los filtros',
      Icono: Leaf,
      acento: 'verde',
    },
    {
      clave: 'periodos',
      titulo: 'Periodos con resultados',
      valor: indicadores ? `${indicadores.periodosConResultados} de ${indicadores.periodosConsultados}` : SIN_DATO,
      detalle: indicadores
        ? `${indicadores.periodosSinCalculo} sin cálculo · ${indicadores.periodosSinResultados} sin resultados con los filtros`
        : 'Sin datos',
      Icono: CalendarDays,
      acento: 'azul',
    },
    {
      clave: 'variacion',
      titulo: 'Variación del último periodo',
      valor: formatoVariacion(variacion),
      detalle:
        variacion === null
          ? 'Se necesitan dos periodos con resultados'
          : 'Frente al periodo anterior con resultados',
      Icono: variacion !== null && variacion < 0 ? TrendingDown : TrendingUp,
      acento: 'turquesa',
    },
    {
      clave: 'alcance',
      titulo: 'Alcance de mayor aporte',
      valor: principal ? etiquetaAlcance(principal) : SIN_DATO,
      detalle: principal
        ? `${formatoPorcentaje(principal.porcentaje)} · ${formatoToneladas(principal.tCo2e)}`
        : 'Sin resultados por alcance',
      Icono: PieChart,
      acento: 'morado',
    },
  ]

  if (indicadores?.intensidad) {
    tarjetas.push({
      clave: 'intensidad',
      titulo: 'Intensidad de emisiones',
      valor: formatoDecimal(indicadores.intensidad.valor, 4),
      detalle: indicadores.intensidad.unidad,
      Icono: Factory,
      acento: 'verde',
    })
  }

  return (
    <section className="est-kpis" aria-label="Indicadores de emisiones" aria-busy={cargando}>
      {tarjetas.map(({ clave, titulo, valor, detalle, Icono, acento }) => (
        <article key={clave} className={`est-kpi est-kpi--${acento}`}>
          <span className="est-kpi-icono" aria-hidden="true">
            <Icono size={20} strokeWidth={2.2} />
          </span>
          <h3>{titulo}</h3>
          <p className="est-kpi-valor" data-testid={`kpi-${clave}`}>
            {valor}
          </p>
          <p className="est-kpi-detalle">{detalle}</p>
        </article>
      ))}
    </section>
  )
}
