import { LayoutGrid } from 'lucide-react'
import type { GrupoCategoriaEmision } from '../../../services/estadisticasCarbonoService'
import GraficaBarrasHorizontales from './GraficaBarrasHorizontales'
import PanelEstadistica from './PanelEstadistica'

const MAXIMO = 10

/**
 * Categoría de emisión: actividad del catálogo GEI
 * (`resultado_carbono.id_actividad_emision`). Es otra dimensión que la actividad operativa.
 */
export default function GraficaCategoriasEmision({
  categorias,
  cargando,
}: {
  categorias: GrupoCategoriaEmision[]
  cargando: boolean
}) {
  const barras = categorias.slice(0, MAXIMO).map((categoria) => ({
    clave: `categoria-${categoria.categoriaEmisionId ?? 'sin'}`,
    nombre: [categoria.codigo, categoria.nombre].filter(Boolean).join(' '),
    detalle: 'Categoría del catálogo GEI',
    tCo2e: categoria.tCo2e,
    porcentaje: categoria.porcentaje,
  }))

  return (
    <PanelEstadistica
      id="est-categorias"
      titulo="Categorías de emisión"
      descripcion={
        categorias.length > MAXIMO
          ? `Las ${MAXIMO} categorías de mayor aporte de ${categorias.length}.`
          : 'Categorías del catálogo GEI, en t CO₂e.'
      }
      icono={LayoutGrid}
      cargando={cargando}
      vacio={barras.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por categoría de emisión.'}
    >
      <GraficaBarrasHorizontales barras={barras} color="var(--hv-impacto)" nombreSerie="Emisiones" />
    </PanelEstadistica>
  )
}
