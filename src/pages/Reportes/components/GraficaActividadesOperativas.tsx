import { Building2 } from 'lucide-react'
import type { GrupoActividadOperativa } from '../../../services/estadisticasCarbonoService'
import GraficaBarrasHorizontales from './GraficaBarrasHorizontales'
import PanelEstadistica from './PanelEstadistica'

const MAXIMO = 10

/**
 * Actividad operativa: la actividad real de un proceso en una sede
 * (`resultado_carbono.id_actividad`). No se mezcla con las categorías de emisión.
 */
export default function GraficaActividadesOperativas({
  actividades,
  cargando,
}: {
  actividades: GrupoActividadOperativa[]
  cargando: boolean
}) {
  const barras = actividades.slice(0, MAXIMO).map((actividad) => ({
    clave: `actividad-${actividad.actividadId ?? 'sin'}`,
    nombre: actividad.nombre,
    detalle: [actividad.proceso, actividad.sede].filter(Boolean).join(' · ') || null,
    tCo2e: actividad.tCo2e,
    porcentaje: actividad.porcentaje,
  }))

  return (
    <PanelEstadistica
      id="est-actividades"
      titulo="Actividades operativas"
      descripcion={
        actividades.length > MAXIMO
          ? `Las ${MAXIMO} actividades de mayor aporte de ${actividades.length}.`
          : 'Actividades de los procesos de cada sede, en t CO₂e.'
      }
      icono={Building2}
      cargando={cargando}
      vacio={barras.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por actividad operativa.'}
    >
      <GraficaBarrasHorizontales barras={barras} color="var(--hv-grafica)" nombreSerie="Emisiones" />
    </PanelEstadistica>
  )
}
