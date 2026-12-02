import { useState } from 'react'
import { LayoutGrid } from 'lucide-react'
import type { GrupoCategoriaEmision } from '../../../services/estadisticasCarbonoService'
import { GraficaDinamica, TIPOS_GRAFICA, type TipoGrafica } from './GraficaDinamica'
import PanelEstadistica from './PanelEstadistica'
import SelectorTipoGrafica from './SelectorTipoGrafica'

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
  const [tipo, setTipo] = useState<TipoGrafica>('horizontal')
  const datos = categorias.slice(0, MAXIMO).map((categoria) => ({
    clave: `categoria-${categoria.categoriaEmisionId ?? 'sin'}`,
    nombre: [categoria.codigo, categoria.nombre].filter(Boolean).join(' '),
    detalle: 'Categoría del catálogo GEI',
    valor: Number(categoria.tCo2e),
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
      acciones={
        <SelectorTipoGrafica
          id="est-tipo-categorias"
          titulo="Categorías de emisión"
          valor={tipo}
          opciones={TIPOS_GRAFICA}
          onCambiar={setTipo}
        />
      }
      vacio={datos.length ? null : cargando ? 'Cargando datos…' : 'Sin resultados por categoría de emisión.'}
    >
      <GraficaDinamica puntos={datos} tipo={tipo} color="var(--hv-impacto)" />
    </PanelEstadistica>
  )
}
