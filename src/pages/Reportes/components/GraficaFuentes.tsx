import { useState } from 'react'
import { Factory } from 'lucide-react'
import type { GrupoFuente } from '../../../services/estadisticasCarbonoService'
import { GraficaDinamica, TIPOS_GRAFICA, type TipoGrafica } from './GraficaDinamica'
import PanelEstadistica from './PanelEstadistica'
import SelectorTipoGrafica from './SelectorTipoGrafica'

const MAXIMO = 10

/** Emisiones por fuente. Barras horizontales de inicio: los nombres suelen ser largos. */
export default function GraficaFuentes({ fuentes, cargando }: { fuentes: GrupoFuente[]; cargando: boolean }) {
  const [tipo, setTipo] = useState<TipoGrafica>('horizontal')
  const visibles = fuentes.slice(0, MAXIMO)
  const datos = visibles.map((fuente, indice) => ({
    clave: `fuente-${fuente.fuenteId}-${indice}`,
    nombre: fuente.nombre,
    detalle: fuente.categoria,
    valor: Number(fuente.tCo2e),
    tCo2e: fuente.tCo2e,
    porcentaje: fuente.porcentaje,
  }))

  return (
    <PanelEstadistica
      id="est-fuentes"
      titulo="Emisiones por fuente"
      descripcion={
        fuentes.length > MAXIMO
          ? `Las ${MAXIMO} fuentes de mayor aporte de ${fuentes.length}; la tabla tiene el detalle completo.`
          : 't CO₂e por fuente de emisión.'
      }
      icono={Factory}
      cargando={cargando}
      acciones={
        <SelectorTipoGrafica
          id="est-tipo-fuentes"
          titulo="Emisiones por fuente"
          valor={tipo}
          opciones={TIPOS_GRAFICA}
          onCambiar={setTipo}
        />
      }
      vacio={datos.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por fuente de emisión.'}
    >
      <GraficaDinamica puntos={datos} tipo={tipo} />
    </PanelEstadistica>
  )
}
