import { useEffect, useMemo, useState } from 'react'
import { History } from 'lucide-react'
import type { FilaResultado, TrazaCalculo } from '../../../services/estadisticasCarbonoService'
import { formatoDecimal, formatoFechaHora, SIN_DATO } from '../estadisticasFormato'
import PanelEstadistica from './PanelEstadistica'

const POR_PAGINA = 10

type Columna = 'periodo' | 'sede' | 'alcance' | 'fuente' | 'actividad' | 'categoria' | 'emisiones'

const COLUMNAS: { clave: Columna; titulo: string }[] = [
  { clave: 'periodo', titulo: 'Periodo' },
  { clave: 'sede', titulo: 'Sede' },
  { clave: 'alcance', titulo: 'Alcance' },
  { clave: 'fuente', titulo: 'Fuente de emisión' },
  { clave: 'actividad', titulo: 'Actividad operativa' },
  { clave: 'categoria', titulo: 'Categoría de emisión' },
  { clave: 'emisiones', titulo: 't CO₂e' },
]

function texto(fila: FilaResultado, columna: Columna): string {
  switch (columna) {
    case 'periodo':
      return fila.periodo
    case 'sede':
      return fila.sede ?? ''
    case 'alcance':
      return fila.alcance
    case 'fuente':
      return fila.fuente
    case 'actividad':
      return fila.actividadOperativa ?? ''
    case 'categoria':
      return fila.categoriaEmision ?? ''
    default:
      return ''
  }
}

/** Resultados agregados por periodo, sede, alcance, fuente, actividad y categoría, con su cálculo de origen. */
export default function TablaResultados({
  filas,
  trazabilidad,
  unidadBase,
  cargando,
}: {
  filas: FilaResultado[]
  trazabilidad: TrazaCalculo[]
  unidadBase: string
  cargando: boolean
}) {
  const [orden, setOrden] = useState<{ columna: Columna | null; ascendente: boolean }>({
    columna: null,
    ascendente: true,
  })
  const [pagina, setPagina] = useState(1)

  const ordenadas = useMemo(() => {
    if (!orden.columna) return filas
    const columna = orden.columna
    const copia = [...filas]
    copia.sort((a, b) => {
      const comparacion =
        columna === 'emisiones'
          ? Number(a.kgCo2e) - Number(b.kgCo2e)
          : texto(a, columna).localeCompare(texto(b, columna), 'es')
      return orden.ascendente ? comparacion : -comparacion
    })
    return copia
  }, [filas, orden])

  useEffect(() => {
    setPagina(1)
  }, [filas])

  const totalPaginas = Math.max(1, Math.ceil(ordenadas.length / POR_PAGINA))
  const paginaSegura = Math.min(pagina, totalPaginas)
  const desde = ordenadas.length === 0 ? 0 : (paginaSegura - 1) * POR_PAGINA
  const visibles = ordenadas.slice(desde, desde + POR_PAGINA)

  function ordenarPor(columna: Columna) {
    setOrden((actual) => ({
      columna,
      ascendente: actual.columna === columna ? !actual.ascendente : columna !== 'emisiones',
    }))
  }

  return (
    <PanelEstadistica
      id="est-tabla"
      titulo="Resultados detallados"
      descripcion={`${filas.length} ${filas.length === 1 ? 'grupo' : 'grupos'} de resultados del cálculo vigente de cada periodo.`}
      icono={History}
      cargando={cargando}
      className="est-panel--completo"
      vacio={filas.length ? null : cargando ? 'Cargando datos…' : 'No hay resultados para los filtros seleccionados.'}
    >
      <div className="est-tabla-contenedor">
        <table className="est-tabla">
          <thead>
            <tr>
              {COLUMNAS.map((columna) => {
                const activa = orden.columna === columna.clave
                return (
                  <th
                    key={columna.clave}
                    scope="col"
                    aria-sort={activa ? (orden.ascendente ? 'ascending' : 'descending') : 'none'}
                    className={columna.clave === 'emisiones' ? 'est-num' : ''}
                  >
                    <button type="button" onClick={() => ordenarPor(columna.clave)}>
                      {columna.titulo}
                      <span aria-hidden="true">{activa ? (orden.ascendente ? ' ▲' : ' ▼') : ''}</span>
                    </button>
                  </th>
                )
              })}
              <th scope="col" className="est-num">
                {unidadBase}
              </th>
              <th scope="col">Cálculo</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((fila, indice) => (
              <tr
                key={`${fila.calculoId}-${fila.sedeId}-${fila.alcanceId}-${fila.fuenteId}-${fila.actividadOperativaId}-${fila.categoriaEmisionId}-${indice}`}
              >
                <td>{fila.periodo}</td>
                <td>{fila.sede ?? <span className="est-tenue">Sin sede asignada</span>}</td>
                <td>{fila.alcance}</td>
                <td>{fila.fuente}</td>
                <td>
                  {fila.actividadOperativa ?? <span className="est-tenue">{SIN_DATO}</span>}
                  {fila.proceso ? <small className="est-tenue"> · {fila.proceso}</small> : null}
                </td>
                <td>{fila.categoriaEmision ?? <span className="est-tenue">{SIN_DATO}</span>}</td>
                <td className="est-num">{formatoDecimal(fila.tCo2e, 4)}</td>
                <td className="est-num">{formatoDecimal(fila.kgCo2e, 2)}</td>
                <td>
                  <span className="est-calculo">#{fila.calculoId}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="est-paginacion">
        <p>
          Mostrando <b>{ordenadas.length === 0 ? 0 : desde + 1}–{Math.min(desde + POR_PAGINA, ordenadas.length)}</b> de{' '}
          <b>{ordenadas.length}</b>
        </p>
        <nav aria-label="Paginación de resultados detallados">
          <button type="button" onClick={() => setPagina((actual) => Math.max(1, actual - 1))} disabled={paginaSegura <= 1}>
            Anterior
          </button>
          <span>
            {paginaSegura} / {totalPaginas}
          </span>
          <button
            type="button"
            onClick={() => setPagina((actual) => Math.min(totalPaginas, actual + 1))}
            disabled={paginaSegura >= totalPaginas}
          >
            Siguiente
          </button>
        </nav>
      </div>

      {trazabilidad.length ? (
        <div className="est-trazabilidad">
          <h3>Trazabilidad de los cálculos usados</h3>
          <ul>
            {trazabilidad.map((traza) => (
              <li key={traza.calculoId}>
                <b>{traza.periodo}</b>
                <span>Cálculo #{traza.calculoId}</span>
                <span>{formatoFechaHora(traza.fechaCalculo)}</span>
                <span>
                  {traza.metodologia ?? 'Metodología sin nombre'}
                  {traza.numeroVersion ? ` · versión ${traza.numeroVersion}` : ''}
                </span>
                {traza.versionMotor ? <span>Motor {traza.versionMotor}</span> : null}
              </li>
            ))}
          </ul>
          <p className="est-tenue">
            Para cada periodo se usa solo el cálculo más reciente; las ejecuciones anteriores no se suman.
          </p>
        </div>
      ) : null}
    </PanelEstadistica>
  )
}
