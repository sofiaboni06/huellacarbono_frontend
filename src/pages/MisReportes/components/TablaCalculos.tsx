import type { ReactNode } from 'react'
import { ArrowDownToLine, ChevronRight, Sheet } from 'lucide-react'
import PanelEstadistica from '../../Reportes/components/PanelEstadistica'
import { descargarArchivo } from '../../../utils/generarPdf'

export interface ColumnaTabla<T> {
  clave: string
  titulo: string
  celda: (fila: T) => ReactNode
  numerica?: boolean
}

interface TablaCalculosProps<T extends { id: string }> {
  id: string
  titulo: string
  descripcion: string
  filas: T[]
  columnas: ColumnaTabla<T>[]
  seleccionado: string | null
  onSeleccionar: (id: string) => void
  /** Etiqueta accesible del botón de cada fila. */
  etiquetaFila: (fila: T) => string
  csv: () => string
  nombreCsv: string
}

export default function TablaCalculos<T extends { id: string }>({
  id,
  titulo,
  descripcion,
  filas,
  columnas,
  seleccionado,
  onSeleccionar,
  etiquetaFila,
  csv,
  nombreCsv,
}: TablaCalculosProps<T>) {
  const descargar = () => {
    const blob = new Blob([`\uFEFF${csv()}`], { type: 'text/csv;charset=utf-8' })
    descargarArchivo(nombreCsv, blob)
  }

  return (
    <PanelEstadistica
      id={id}
      titulo={titulo}
      descripcion={descripcion}
      icono={Sheet}
      className="mrp-panel mrp-tabla-panel"
      vacio={filas.length ? null : 'No hay cálculos con estos filtros.'}
      acciones={
        <button type="button" className="mrp-boton-sec" onClick={descargar} disabled={!filas.length}>
          <ArrowDownToLine size={15} strokeWidth={2.3} aria-hidden="true" />
          Descargar CSV
        </button>
      }
    >
      <div className="mrp-tabla-marco">
        <table className="mrp-tabla">
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th key={columna.clave} scope="col" className={columna.numerica ? 'num' : undefined}>
                  {columna.titulo}
                </th>
              ))}
              <th scope="col">
                <span className="mrp-oculto">Detalle</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) => {
              const activa = fila.id === seleccionado
              return (
                <tr
                  key={fila.id}
                  className={activa ? 'activa' : undefined}
                  onClick={() => onSeleccionar(fila.id)}
                >
                  {columnas.map((columna) => (
                    <td key={columna.clave} className={columna.numerica ? 'num' : undefined}>
                      {columna.celda(fila)}
                    </td>
                  ))}
                  <td className="mrp-tabla-accion">
                    <button
                      type="button"
                      aria-pressed={activa}
                      aria-label={etiquetaFila(fila)}
                      onClick={(evento) => {
                        evento.stopPropagation()
                        onSeleccionar(fila.id)
                      }}
                    >
                      Ver
                      <ChevronRight size={14} strokeWidth={2.4} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </PanelEstadistica>
  )
}
