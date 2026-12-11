import { RotateCcw } from 'lucide-react'
import { FILTROS_VACIOS } from '../misReportesDatos'
import type { FiltrosReporte, OpcionFiltro } from '../misReportesDatos'

interface FiltrosMisReportesProps {
  prefijo: string
  filtros: FiltrosReporte
  onCambiar: (filtros: FiltrosReporte) => void
  organizaciones: OpcionFiltro[]
  periodos: OpcionFiltro[]
  estados: OpcionFiltro[]
  deshabilitado?: boolean
}

function Campo({
  id,
  etiqueta,
  todos,
  valor,
  opciones,
  onCambiar,
  deshabilitado,
}: {
  id: string
  etiqueta: string
  todos: string
  valor: string
  opciones: OpcionFiltro[]
  onCambiar: (valor: string) => void
  deshabilitado?: boolean
}) {
  return (
    <div className="vst-campo est-campo">
      <label htmlFor={id}>{etiqueta}</label>
      <select
        id={id}
        className="vst-select"
        value={valor}
        disabled={deshabilitado || opciones.length === 0}
        onChange={(evento) => onCambiar(evento.target.value)}
      >
        <option value="">{todos}</option>
        {opciones.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function FiltrosMisReportes({
  prefijo,
  filtros,
  onCambiar,
  organizaciones,
  periodos,
  estados,
  deshabilitado,
}: FiltrosMisReportesProps) {
  const activos = Boolean(filtros.organizacionId || filtros.periodoId || filtros.estado)
  return (
    <div className="mrp-filtros" role="search" aria-label="Filtrar mis cálculos">
      {organizaciones.length > 1 ? (
        <Campo
          id={`${prefijo}-organizacion`}
          etiqueta="Organización"
          todos="Todas mis organizaciones"
          valor={filtros.organizacionId}
          opciones={organizaciones}
          deshabilitado={deshabilitado}
          onCambiar={(organizacionId) => onCambiar({ ...filtros, organizacionId, periodoId: '' })}
        />
      ) : null}
      <Campo
        id={`${prefijo}-periodo`}
        etiqueta="Periodo"
        todos="Todos los periodos"
        valor={filtros.periodoId}
        opciones={periodos}
        deshabilitado={deshabilitado}
        onCambiar={(periodoId) => onCambiar({ ...filtros, periodoId })}
      />
      <Campo
        id={`${prefijo}-estado`}
        etiqueta="Estado"
        todos="Todos los estados"
        valor={filtros.estado}
        opciones={estados}
        deshabilitado={deshabilitado}
        onCambiar={(estado) => onCambiar({ ...filtros, estado })}
      />
      <button
        type="button"
        className="mrp-limpiar"
        disabled={!activos}
        onClick={() => onCambiar(FILTROS_VACIOS)}
      >
        <RotateCcw size={14} strokeWidth={2.3} aria-hidden="true" />
        Limpiar
      </button>
    </div>
  )
}
