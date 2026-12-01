import type { ReactNode } from 'react'
import { ChartColumn } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface PanelEstadisticaProps {
  id: string
  titulo: string
  descripcion?: string
  icono?: LucideIcon
  acciones?: ReactNode
  /** Mensaje de estado vacío; si existe, reemplaza al contenido. */
  vacio?: string | null
  cargando?: boolean
  className?: string
  children?: ReactNode
}

/** Tarjeta de vidrio común a gráficas y tabla, con su estado vacío. */
export default function PanelEstadistica({
  id,
  titulo,
  descripcion,
  icono: Icono = ChartColumn,
  acciones,
  vacio,
  cargando = false,
  className = '',
  children,
}: PanelEstadisticaProps) {
  return (
    <section
      className={`est-panel ${cargando ? 'est-panel--cargando' : ''} ${className}`.trim()}
      aria-labelledby={`${id}-titulo`}
      aria-busy={cargando}
    >
      <header className="est-panel-cabecera">
        <span className="est-panel-icono" aria-hidden="true">
          <Icono size={17} strokeWidth={2.3} />
        </span>
        <div className="est-panel-textos">
          <h2 id={`${id}-titulo`}>{titulo}</h2>
          {descripcion ? <p>{descripcion}</p> : null}
        </div>
        {acciones ? <div className="est-panel-acciones">{acciones}</div> : null}
      </header>
      {vacio ? (
        <p className="est-vacio" role="status">
          {vacio}
        </p>
      ) : (
        children
      )}
    </section>
  )
}
