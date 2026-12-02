import { useState } from 'react'
import { Building2 } from 'lucide-react'
import type { GrupoActividadOperativa } from '../../../services/estadisticasCarbonoService'
import { GraficaDinamica, TIPOS_GRAFICA, type TipoGrafica } from './GraficaDinamica'
import PanelEstadistica from './PanelEstadistica'
import SelectorTipoGrafica from './SelectorTipoGrafica'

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
  const [tipo, setTipo] = useState<TipoGrafica>('horizontal')
  const datos = actividades.slice(0, MAXIMO).map((actividad) => ({
    clave: `actividad-${actividad.actividadId ?? 'sin'}`,
    nombre: actividad.nombre,
    detalle: [actividad.proceso, actividad.sede].filter(Boolean).join(' · ') || null,
    valor: Number(actividad.tCo2e),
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
      acciones={
        <SelectorTipoGrafica
          id="est-tipo-actividades"
          titulo="Actividades operativas"
          valor={tipo}
          opciones={TIPOS_GRAFICA}
          onCambiar={setTipo}
        />
      }
      vacio={datos.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por actividad operativa.'}
    >
      <GraficaDinamica puntos={datos} tipo={tipo} color="var(--hv-grafica)" />
    </PanelEstadistica>
  )
}
