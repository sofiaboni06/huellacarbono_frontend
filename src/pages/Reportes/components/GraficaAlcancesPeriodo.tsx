import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import type { GrupoAlcance, PuntoEvolucion } from '../../../services/estadisticasCarbonoService'
import { claveAlcance, colorAlcance, etiquetaAlcance, filasAlcancesPorPeriodo } from '../estadisticasFormato'
import { GraficaComparativa, TIPOS_COMPARATIVA, type TipoComparativa } from './GraficaDinamica'
import PanelEstadistica from './PanelEstadistica'
import SelectorTipoGrafica from './SelectorTipoGrafica'

/** Comparación de los alcances 1, 2 y 3 en cada periodo. */
export default function GraficaAlcancesPeriodo({
  puntos,
  alcances,
  cargando,
}: {
  puntos: PuntoEvolucion[]
  alcances: GrupoAlcance[]
  cargando: boolean
}) {
  const [tipo, setTipo] = useState<TipoComparativa>('apiladas')
  const series = alcances.map((alcance) => ({
    clave: claveAlcance(alcance.alcanceId),
    nombre: etiquetaAlcance(alcance),
    color: colorAlcance(alcance),
  }))
  const filas = filasAlcancesPorPeriodo(puntos).map((fila) => ({
    nombre: String(fila.periodo),
    estado: String(fila.estado),
    valores: Object.fromEntries(series.map((serie) => [serie.clave, (fila[serie.clave] as number | null) ?? null])),
  }))
  const hayDatos = puntos.some((punto) => punto.estado === 'CON_RESULTADOS')

  return (
    <PanelEstadistica
      id="est-alcances-periodo"
      titulo="Alcances por periodo"
      descripcion="Comparación de los alcances 1, 2 y 3 en t CO₂e."
      icono={BarChart3}
      cargando={cargando}
      acciones={
        <SelectorTipoGrafica
          id="est-tipo-alcances"
          titulo="Alcances por periodo"
          valor={tipo}
          opciones={TIPOS_COMPARATIVA}
          onCambiar={setTipo}
        />
      }
      vacio={hayDatos ? null : cargando ? 'Cargando datos…' : 'No hay resultados para comparar entre periodos.'}
    >
      <GraficaComparativa filas={filas} series={series} tipo={tipo} />
    </PanelEstadistica>
  )
}
