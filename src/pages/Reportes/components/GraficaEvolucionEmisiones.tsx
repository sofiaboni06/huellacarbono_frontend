import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import type { PuntoEvolucion } from '../../../services/estadisticasCarbonoService'
import { aNumeroGrafica, etiquetaEstadoPeriodo, formatoDecimal } from '../estadisticasFormato'
import { GraficaDinamica, TIPOS_GRAFICA, type TipoGrafica } from './GraficaDinamica'
import PanelEstadistica from './PanelEstadistica'
import SelectorTipoGrafica from './SelectorTipoGrafica'

const COLOR = 'var(--hv-turquesa)'

/** Evolución de las emisiones (t CO2e) del cálculo vigente de cada periodo. */
export default function GraficaEvolucionEmisiones({
  puntos,
  cargando,
}: {
  puntos: PuntoEvolucion[]
  cargando: boolean
}) {
  const [tipo, setTipo] = useState<TipoGrafica>('area')
  const datos = puntos.map((punto) => ({
    clave: `periodo-${punto.periodoId}`,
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
      acciones={
        <SelectorTipoGrafica
          id="est-tipo-evolucion"
          titulo="Evolución de emisiones"
          valor={tipo}
          opciones={TIPOS_GRAFICA}
          onCambiar={setTipo}
        />
      }
      vacio={
        cargando && !puntos.length
          ? 'Cargando datos…'
          : conValor.length
            ? null
            : 'No hay resultados calculados para los filtros seleccionados.'
      }
    >
      <GraficaDinamica
        puntos={datos}
        tipo={tipo}
        color={COLOR}
        ariaLabel={`Evolución de emisiones: ${conValor.map((punto) => `${punto.nombre} ${formatoDecimal(punto.tCo2e)} t CO2e`).join('; ')}`}
      />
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
