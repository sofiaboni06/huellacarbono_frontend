import {
  ChartArea,
  ChartBar,
  ChartColumn,
  ChartColumnStacked,
  ChartLine,
  ChartPie,
  CircleDashed,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type FormaGrafica = 'linea' | 'barras' | 'horizontal' | 'area' | 'dona' | 'pastel' | 'apiladas'

const FORMAS: Record<FormaGrafica, { etiqueta: string; Icono: LucideIcon }> = {
  linea: { etiqueta: 'Línea', Icono: ChartLine },
  barras: { etiqueta: 'Barras', Icono: ChartColumn },
  apiladas: { etiqueta: 'Apiladas', Icono: ChartColumnStacked },
  horizontal: { etiqueta: 'Horizontal', Icono: ChartBar },
  area: { etiqueta: 'Área', Icono: ChartArea },
  dona: { etiqueta: 'Dona', Icono: CircleDashed },
  pastel: { etiqueta: 'Circular', Icono: ChartPie },
}

interface SelectorFormaProps<T extends FormaGrafica> {
  /** Nombre del gráfico, para el lector de pantalla. */
  titulo: string
  valor: T
  opciones: readonly T[]
  onCambiar: (valor: T) => void
}

/** Conmutador segmentado: cambia la forma del gráfico sin recargar datos. */
export default function SelectorForma<T extends FormaGrafica>({ titulo, valor, opciones, onCambiar }: SelectorFormaProps<T>) {
  return (
    <div className="mrp-formas" role="radiogroup" aria-label={`Tipo de gráfico: ${titulo}`}>
      {opciones.map((opcion) => {
        const { etiqueta, Icono } = FORMAS[opcion]
        const activa = opcion === valor
        return (
          <button
            key={opcion}
            type="button"
            role="radio"
            aria-checked={activa}
            className={`mrp-forma ${activa ? 'activa' : ''}`}
            title={etiqueta}
            onClick={() => onCambiar(opcion)}
          >
            <Icono size={15} strokeWidth={2.3} aria-hidden="true" />
            <span>{etiqueta}</span>
          </button>
        )
      })}
    </div>
  )
}
