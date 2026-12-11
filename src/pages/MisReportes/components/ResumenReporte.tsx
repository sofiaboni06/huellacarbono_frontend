import { CalendarClock, Gauge, Layers, TrendingDown, TrendingUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatoCantidad, formatoFechaHora, formatoVariacion, SIN_DATO } from '../../Reportes/estadisticasFormato'
import type { ResumenReporte as Resumen } from '../misReportesDatos'

interface Tarjeta {
  clave: string
  etiqueta: string
  valor: string
  nota: string
  Icono: LucideIcon
  tono?: 'sube' | 'baja'
}

function texto(valor: number | null, unidad: string) {
  return valor === null ? SIN_DATO : formatoCantidad(String(valor), unidad)
}

export default function ResumenReporte({
  resumen,
  unidad,
  nombreTotal,
}: {
  resumen: Resumen
  unidad: string
  nombreTotal: string
}) {
  const sube = resumen.variacion !== null && resumen.variacion > 0
  const tarjetas: Tarjeta[] = [
    {
      clave: 'total',
      etiqueta: nombreTotal,
      valor: texto(resumen.total, unidad),
      nota: `Suma de ${resumen.cantidad} ${resumen.cantidad === 1 ? 'cálculo' : 'cálculos'}`,
      Icono: Layers,
    },
    {
      clave: 'promedio',
      etiqueta: 'Promedio por cálculo',
      valor: texto(resumen.promedio, unidad),
      nota: `${resumen.organizaciones} ${resumen.organizaciones === 1 ? 'organización' : 'organizaciones'}`,
      Icono: Gauge,
    },
    {
      clave: 'ultimo',
      etiqueta: 'Último cálculo',
      valor: texto(resumen.ultimo, unidad),
      nota: resumen.fechaUltimo ? formatoFechaHora(resumen.fechaUltimo) : 'Sin fecha',
      Icono: CalendarClock,
    },
    {
      clave: 'variacion',
      etiqueta: 'Frente al anterior',
      valor: resumen.variacion === null ? SIN_DATO : formatoVariacion(resumen.variacion),
      nota: resumen.variacion === null ? 'Se necesitan dos cálculos' : sube ? 'Aumentó la huella' : 'Disminuyó la huella',
      Icono: sube ? TrendingUp : TrendingDown,
      tono: resumen.variacion === null ? undefined : sube ? 'sube' : 'baja',
    },
  ]

  return (
    <ul className="mrp-kpis" aria-label="Resumen de tus cálculos">
      {tarjetas.map(({ clave, etiqueta, valor, nota, Icono, tono }) => (
        <li key={clave} className={`mrp-kpi ${tono ? `mrp-kpi--${tono}` : ''}`}>
          <span className="mrp-kpi-icono" aria-hidden="true">
            <Icono size={18} strokeWidth={2.2} />
          </span>
          <span className="mrp-kpi-etiqueta">{etiqueta}</span>
          <b className="mrp-kpi-valor">{valor}</b>
          <small>{nota}</small>
        </li>
      ))}
    </ul>
  )
}
