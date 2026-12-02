import { useState } from 'react'
import { PieChart as IconoDona } from 'lucide-react'
import type { GrupoAlcance } from '../../../services/estadisticasCarbonoService'
import { colorAlcance, etiquetaAlcance } from '../estadisticasFormato'
import { GraficaDinamica, TIPOS_GRAFICA, type TipoGrafica } from './GraficaDinamica'
import PanelEstadistica from './PanelEstadistica'
import SelectorTipoGrafica from './SelectorTipoGrafica'

/** Participación de cada alcance en el total filtrado. */
export default function GraficaDistribucionAlcances({
  alcances,
  totalTCo2e,
  cargando,
}: {
  alcances: GrupoAlcance[]
  totalTCo2e: string | null
  cargando: boolean
}) {
  const [tipo, setTipo] = useState<TipoGrafica>('dona')
  const datos = alcances.map((alcance) => ({
    clave: `alcance-${alcance.alcanceId}`,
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
      acciones={
        <SelectorTipoGrafica
          id="est-tipo-distribucion"
          titulo="Distribución por alcances"
          valor={tipo}
          opciones={TIPOS_GRAFICA}
          onCambiar={setTipo}
        />
      }
      vacio={datos.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por alcance.'}
    >
      <GraficaDinamica puntos={datos} tipo={tipo} totalCentro={totalTCo2e} />
    </PanelEstadistica>
  )
}
