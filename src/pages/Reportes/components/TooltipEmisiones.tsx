import { etiquetaEstadoPeriodo, formatoCantidad, formatoPorcentaje, SIN_DATO, UNIDAD_CARBONO } from '../estadisticasFormato'
import type { EstadoPeriodoTexto } from '../estadisticasFormato'

interface EntradaTooltip {
  name?: string | number
  value?: unknown
  color?: string
  dataKey?: unknown
  payload?: Record<string, unknown>
}

interface TooltipEmisionesProps {
  active?: boolean
  payload?: readonly EntradaTooltip[]
  label?: unknown
  unidad?: string
}

/**
 * Tooltip común de las gráficas. Muestra el texto decimal original (`tCo2e`)
 * cuando la fila lo trae, para no enseñar el número redondeado de la gráfica.
 * Un valor ausente se muestra como «—» con el motivo del periodo.
 */
export default function TooltipEmisiones({ active, payload, label, unidad = UNIDAD_CARBONO }: TooltipEmisionesProps) {
  if (!active || !payload?.length) return null
  const fila = payload[0]?.payload ?? {}
  const titulo = String(fila.nombreCompleto ?? fila.nombre ?? label ?? '')
  const estado = fila.estado as EstadoPeriodoTexto | undefined
  const detalle = typeof fila.detalle === 'string' ? fila.detalle : null
  const porcentaje = typeof fila.porcentaje === 'number' ? fila.porcentaje : null
  const unaSerie = payload.length === 1

  return (
    <div className="est-tooltip">
      {titulo ? <p className="est-tooltip-titulo">{titulo}</p> : null}
      {detalle ? <p className="est-tooltip-detalle">{detalle}</p> : null}
      <ul>
        {payload.map((entrada, indice) => {
          const valorTexto =
            unaSerie && typeof fila.tCo2e === 'string'
              ? formatoCantidad(fila.tCo2e, unidad, 4)
              : typeof entrada.value === 'number'
                ? formatoCantidad(String(entrada.value), unidad, 4)
                : SIN_DATO
          return (
            <li key={`${String(entrada.dataKey ?? entrada.name)}-${indice}`}>
              <span className="est-tooltip-muestra" style={{ background: entrada.color }} aria-hidden="true" />
              <span>{String(entrada.name ?? '')}</span>
              <b>{valorTexto}</b>
            </li>
          )
        })}
      </ul>
      {porcentaje !== null ? <p className="est-tooltip-nota">{formatoPorcentaje(porcentaje)} del total filtrado</p> : null}
      {estado && estado !== 'CON_RESULTADOS' ? (
        <p className="est-tooltip-nota">{etiquetaEstadoPeriodo(estado)}</p>
      ) : null}
    </div>
  )
}
