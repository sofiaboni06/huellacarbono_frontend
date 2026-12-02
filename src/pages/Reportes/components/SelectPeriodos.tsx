import { useEffect, useId, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import type { OpcionesEstadisticas } from '../../../services/estadisticasCarbonoService'
import { alternarId } from '../estadisticasFormato'

type Periodo = OpcionesEstadisticas['periodos'][number]

/**
 * Periodos como el resto de filtros: un select cerrado.
 * Abre una lista para marcar varios; vacío significa «todos».
 */
export default function SelectPeriodos({
  periodos,
  elegidos,
  onCambiar,
  deshabilitado,
}: {
  periodos: Periodo[]
  elegidos: number[]
  onCambiar: (ids: number[]) => void
  deshabilitado: boolean
}) {
  const [abierto, setAbierto] = useState(false)
  const caja = useRef<HTMLDivElement>(null)
  const etiquetaId = useId()
  const listaId = useId()

  useEffect(() => {
    if (!abierto) return
    function cerrarSiSale(evento: MouseEvent) {
      if (!caja.current?.contains(evento.target as Node)) setAbierto(false)
    }
    function cerrarConEscape(evento: KeyboardEvent) {
      if (evento.key === 'Escape') setAbierto(false)
    }
    document.addEventListener('mousedown', cerrarSiSale)
    document.addEventListener('keydown', cerrarConEscape)
    return () => {
      document.removeEventListener('mousedown', cerrarSiSale)
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }, [abierto])

  const texto =
    elegidos.length === 0
      ? 'Todos los periodos'
      : elegidos.length === 1
        ? (periodos.find((periodo) => periodo.id === elegidos[0])?.nombre ?? '1 periodo')
        : `${elegidos.length} periodos`

  return (
    <div className="vst-campo est-campo est-periodos-campo" ref={caja}>
      <label id={etiquetaId} htmlFor="est-periodos">
        Periodos
      </label>
      <button
        id="est-periodos"
        type="button"
        className="vst-select est-select-multiple"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={listaId}
        aria-labelledby={etiquetaId}
        disabled={deshabilitado || !periodos.length}
        onClick={() => setAbierto((actual) => !actual)}
      >
        <span>{periodos.length ? texto : 'Sin periodos'}</span>
      </button>
      {abierto ? (
        <ul id={listaId} className="est-lista-periodos" role="listbox" aria-labelledby={etiquetaId} aria-multiselectable="true">
          <li>
            <button
              type="button"
              className="est-opcion-periodo"
              role="option"
              aria-selected={elegidos.length === 0}
              onClick={() => onCambiar([])}
            >
              <span>Todos los periodos</span>
              {elegidos.length === 0 ? <Check size={14} strokeWidth={2.6} aria-hidden="true" /> : null}
            </button>
          </li>
          {periodos.map((periodo) => {
            const activo = elegidos.includes(periodo.id)
            return (
              <li key={periodo.id}>
                <button
                  type="button"
                  className="est-opcion-periodo"
                  role="option"
                  aria-selected={activo}
                  title={
                    periodo.tieneCalculo
                      ? `${periodo.fechaInicio} a ${periodo.fechaFin}`
                      : 'Periodo sin cálculo de carbono'
                  }
                  onClick={() => onCambiar(alternarId(elegidos, periodo.id))}
                >
                  <span>
                    {periodo.nombre}
                    {periodo.tieneCalculo ? null : <small>Sin cálculo</small>}
                  </span>
                  {activo ? <Check size={14} strokeWidth={2.6} aria-hidden="true" /> : null}
                </button>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
