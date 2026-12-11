import { useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import PanelEstadistica from '../../Reportes/components/PanelEstadistica'
import { GraficaComparativa, GraficaDinamica } from '../../Reportes/components/GraficaDinamica'
import type { FilaGrafica, PuntoGrafica, SerieGrafica } from '../../Reportes/components/GraficaDinamica'
import SelectorForma from './SelectorForma'
import type { FormaGrafica } from './SelectorForma'

type FormaSerie = Exclude<FormaGrafica, 'apiladas'>
type FormaComparativa = Exclude<FormaGrafica, 'horizontal'>

type DatosPanel =
  | { tipo: 'serie'; puntos: PuntoGrafica[]; color?: string; totalCentro?: string | null; nombreSerie?: string }
  | { tipo: 'comparativa'; filas: FilaGrafica[]; series: SerieGrafica[] }

interface PanelGraficoProps<F extends FormaGrafica> {
  id: string
  titulo: string
  descripcion?: string
  icono?: LucideIcon
  formas: readonly F[]
  formaInicial: F
  datos: DatosPanel
  unidad: string
  /** Controles extra junto al conmutador (p. ej. la dimensión del desglose). */
  extra?: ReactNode
  vacio?: string | null
  cargando?: boolean
  className?: string
}

/** Panel con su gráfico y el conmutador línea / barras / circular. */
export default function PanelGrafico<F extends FormaGrafica>({
  id,
  titulo,
  descripcion,
  icono,
  formas,
  formaInicial,
  datos,
  unidad,
  extra,
  vacio,
  cargando,
  className = '',
}: PanelGraficoProps<F>) {
  const [forma, setForma] = useState<F>(formaInicial)
  const [animar] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  return (
    <PanelEstadistica
      id={id}
      titulo={titulo}
      descripcion={descripcion}
      icono={icono}
      vacio={vacio}
      cargando={cargando}
      className={`mrp-panel ${className}`.trim()}
      acciones={
        <div className="mrp-panel-acciones">
          {extra}
          <SelectorForma titulo={titulo} valor={forma} opciones={formas} onCambiar={setForma} />
        </div>
      }
    >
      <div className="mrp-lienzo" key={forma}>
        {datos.tipo === 'serie' ? (
          <GraficaDinamica
            puntos={datos.puntos}
            tipo={forma as FormaSerie}
            color={datos.color}
            totalCentro={datos.totalCentro}
            nombreSerie={datos.nombreSerie}
            unidad={unidad}
            ariaLabel={titulo}
            animar={animar}
          />
        ) : (
          <GraficaComparativa
            filas={datos.filas}
            series={datos.series}
            tipo={forma as FormaComparativa}
            unidad={unidad}
            ariaLabel={titulo}
            animar={animar}
          />
        )}
      </div>
    </PanelEstadistica>
  )
}
