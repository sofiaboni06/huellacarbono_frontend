import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ChartColumnStacked, ChartLine, ChartPie, ListTree } from 'lucide-react'
import { ErrorApi } from '../../services/api'
import { listarCalculosCarbono, obtenerCalculoCarbono } from '../../services/calculosService'
import type { CalculoCarbono } from '../../services/calculosService'
import { colorSerie, formatoDecimal, formatoFechaHora, UNIDAD_CARBONO } from '../Reportes/estadisticasFormato'
import {
  aCsv,
  agruparCarbono,
  comparativaAlcances,
  DIMENSIONES_CARBONO,
  etiquetaEstado,
  evolucionCarbono,
  filtrarCalculos,
  FILTROS_VACIOS,
  opcionesFiltros,
  ordenarCronologico,
  resumenCarbono,
} from './misReportesDatos'
import type { DimensionCarbono, FiltrosReporte } from './misReportesDatos'
import DetalleCarbono from './components/DetalleCarbono'
import FiltrosMisReportes from './components/FiltrosMisReportes'
import PanelGrafico from './components/PanelGrafico'
import ResumenReporte from './components/ResumenReporte'
import TablaCalculos from './components/TablaCalculos'
import type { ColumnaTabla } from './components/TablaCalculos'

/** Los desgloses salen del detalle de cada cálculo; se piden solo los más recientes. */
const MAX_DETALLES = 30
const COLOR_CARBONO = '#1677f2'

const COLUMNAS: ColumnaTabla<CalculoCarbono>[] = [
  { clave: 'fecha', titulo: 'Fecha', celda: (c) => formatoFechaHora(c.fechaCalculo) },
  { clave: 'organizacion', titulo: 'Organización', celda: (c) => c.organizacionNombre },
  { clave: 'periodo', titulo: 'Periodo', celda: (c) => c.periodoNombre },
  {
    clave: 'metodologia',
    titulo: 'Metodología',
    celda: (c) => [c.metodologiaNombre, c.numeroVersion].filter(Boolean).join(' · '),
  },
  {
    clave: 'estado',
    titulo: 'Estado',
    celda: (c) => <span className={`mrp-chip mrp-chip--${c.estado.toLowerCase()}`}>{etiquetaEstado(c.estado)}</span>,
  },
  { clave: 'total', titulo: 't CO₂e', numerica: true, celda: (c) => formatoDecimal(c.toneladasCo2e, 3) },
]

export default function ReporteCarbono() {
  const [calculos, setCalculos] = useState<CalculoCarbono[] | null>(null)
  const [error, setError] = useState('')
  const [detalles, setDetalles] = useState<Record<string, CalculoCarbono>>({})
  const [fallidos, setFallidos] = useState<ReadonlySet<string>>(() => new Set())
  const [filtros, setFiltros] = useState<FiltrosReporte>(FILTROS_VACIOS)
  const [dimension, setDimension] = useState<DimensionCarbono>('porFuente')
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const detalleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let vivo = true
    listarCalculosCarbono()
      .then((lista) => {
        if (vivo) setCalculos(lista)
      })
      .catch((causa: unknown) => {
        if (!vivo) return
        setCalculos([])
        setError(causa instanceof ErrorApi ? causa.message : 'No se pudieron cargar tus cálculos de carbono.')
      })
    return () => {
      vivo = false
    }
  }, [])

  const todos = useMemo(() => calculos ?? [], [calculos])
  const filtrados = useMemo(() => filtrarCalculos(todos, filtros), [todos, filtros])
  const opciones = useMemo(() => opcionesFiltros(todos, filtros.organizacionId), [todos, filtros.organizacionId])
  const recientes = useMemo(() => ordenarCronologico(filtrados).slice(-MAX_DETALLES), [filtrados])
  const clavePendientes = [...new Set([...recientes.map((c) => c.id), ...(seleccionado ? [seleccionado] : [])])]
    .filter((id) => !detalles[id] && !fallidos.has(id))
    .join(',')
  const cargandoDetalles = clavePendientes !== ''

  useEffect(() => {
    if (!clavePendientes) return
    let vivo = true
    const ids = clavePendientes.split(',')
    void Promise.allSettled(ids.map((id) => obtenerCalculoCarbono(id))).then((respuestas) => {
      if (!vivo) return
      const nuevos: Record<string, CalculoCarbono> = {}
      const fallaron: string[] = []
      respuestas.forEach((respuesta, indice) => {
        if (respuesta.status === 'fulfilled') nuevos[respuesta.value.id] = respuesta.value
        else fallaron.push(ids[indice])
      })
      setDetalles((previos) => ({ ...previos, ...nuevos }))
      if (fallaron.length) setFallidos((previos) => new Set([...previos, ...fallaron]))
    })
    return () => {
      vivo = false
    }
  }, [clavePendientes])

  const detallados = recientes.map((c) => detalles[c.id]).filter((c): c is CalculoCarbono => Boolean(c))
  const resumen = resumenCarbono(filtrados)
  const evolucion = evolucionCarbono(filtrados)
  const alcances = agruparCarbono(detallados, 'porAlcance').map((p, i) => ({ ...p, color: colorSerie(i) }))
  const desglose = agruparCarbono(detallados, dimension, 8).map((p, i) => ({ ...p, color: colorSerie(i + 2) }))
  const comparativa = comparativaAlcances(detallados, colorSerie)
  const filasTabla = [...filtrados].reverse()
  const elegido = seleccionado ? detalles[seleccionado] ?? todos.find((c) => c.id === seleccionado) ?? null : null
  const sinDesglose = !cargandoDetalles && detallados.length > 0 && !alcances.length
  const cargandoDesglose = cargandoDetalles && !detallados.length
  const recortado = filtrados.length > MAX_DETALLES

  const seleccionar = (id: string) => {
    setSeleccionado(id)
    window.requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  if (calculos === null) {
    return (
      <p className="est-vacio" role="status">
        Cargando tus cálculos de carbono…
      </p>
    )
  }

  return (
    <div className="mrp-reporte">
      {error ? (
        <p className="est-error" role="alert">
          <AlertTriangle size={16} strokeWidth={2.4} aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <FiltrosMisReportes
        prefijo="mrp-carbono"
        filtros={filtros}
        onCambiar={(siguientes) => {
          setFiltros(siguientes)
          setSeleccionado(null)
        }}
        organizaciones={opciones.organizaciones}
        periodos={opciones.periodos}
        estados={opciones.estados}
      />

      {!todos.length && !error ? (
        <p className="est-vacio mrp-vacio" role="status">
          Aún no has realizado cálculos de huella de carbono. Cuando calcules un periodo, sus reportes aparecerán aquí.
        </p>
      ) : (
        <>
          <ResumenReporte resumen={resumen} unidad={UNIDAD_CARBONO} nombreTotal="Emisiones acumuladas" />

          <div className="mrp-rejilla">
            <PanelGrafico
              id="mrp-carbono-evolucion"
              titulo="Evolución de emisiones"
              descripcion="Toneladas de CO₂e de cada cálculo, en orden cronológico."
              icono={ChartLine}
              className="mrp-panel--ancho"
              formas={['linea', 'area', 'barras'] as const}
              formaInicial="linea"
              unidad={UNIDAD_CARBONO}
              datos={{ tipo: 'serie', puntos: evolucion, color: COLOR_CARBONO }}
              vacio={evolucion.length ? null : 'Sin cálculos para graficar.'}
            />
            <PanelGrafico
              id="mrp-carbono-alcances"
              titulo="Distribución por alcance"
              descripcion="Alcances 1, 2 y 3 sumados en los cálculos filtrados."
              icono={ChartPie}
              formas={['dona', 'pastel', 'barras'] as const}
              formaInicial="dona"
              unidad={UNIDAD_CARBONO}
              datos={{ tipo: 'serie', puntos: alcances }}
              cargando={cargandoDesglose}
              vacio={sinDesglose ? 'Tus cálculos no traen desglose por alcance.' : null}
            />
            <PanelGrafico
              id="mrp-carbono-desglose"
              titulo="¿De dónde vienen tus emisiones?"
              descripcion="Las 8 categorías con más peso; el resto se agrupa en «Otras»."
              icono={ListTree}
              formas={['horizontal', 'barras', 'dona', 'pastel'] as const}
              formaInicial="horizontal"
              unidad={UNIDAD_CARBONO}
              datos={{ tipo: 'serie', puntos: desglose }}
              cargando={cargandoDesglose}
              vacio={!cargandoDesglose && detallados.length > 0 && !desglose.length ? 'Sin datos para esta dimensión.' : null}
              extra={
                <select
                  className="vst-select mrp-dimension"
                  aria-label="Agrupar emisiones por"
                  value={dimension}
                  onChange={(evento) => setDimension(evento.target.value as DimensionCarbono)}
                >
                  {DIMENSIONES_CARBONO.filter((d) => d.valor !== 'porAlcance').map((opcion) => (
                    <option key={opcion.valor} value={opcion.valor}>
                      Por {opcion.etiqueta.toLowerCase()}
                    </option>
                  ))}
                </select>
              }
            />
            <PanelGrafico
              id="mrp-carbono-comparativa"
              titulo="Alcances en cada cálculo"
              descripcion="Cómo cambia el peso de cada alcance entre periodos."
              icono={ChartColumnStacked}
              className="mrp-panel--ancho"
              formas={['apiladas', 'barras', 'linea', 'area'] as const}
              formaInicial="apiladas"
              unidad={UNIDAD_CARBONO}
              datos={{ tipo: 'comparativa', ...comparativa }}
              cargando={cargandoDesglose}
              vacio={sinDesglose ? 'Tus cálculos no traen desglose por alcance.' : null}
            />
          </div>
          {recortado ? (
            <p className="mrp-nota">
              Los desgloses usan tus {MAX_DETALLES} cálculos más recientes; filtra por periodo para ver otros.
            </p>
          ) : null}

          <TablaCalculos
            id="mrp-carbono-tabla"
            titulo="Detalle de tus cálculos"
            descripcion="Elige un cálculo para ver su desglose y sus líneas de emisión."
            filas={filasTabla}
            columnas={COLUMNAS}
            seleccionado={seleccionado}
            onSeleccionar={seleccionar}
            etiquetaFila={(c) => `Ver detalle del cálculo de ${c.periodoNombre}`}
            nombreCsv="mis-calculos-carbono.csv"
            csv={() =>
              aCsv(
                ['Id', 'Fecha', 'Organización', 'Periodo', 'Metodología', 'Versión', 'Estado', 't CO2e', 'Intensidad'],
                filasTabla.map((c) => [
                  c.id,
                  c.fechaCalculo,
                  c.organizacionNombre,
                  c.periodoNombre,
                  c.metodologiaNombre,
                  c.numeroVersion,
                  etiquetaEstado(c.estado),
                  c.toneladasCo2e,
                  c.intensidadCo2e,
                ]),
              )
            }
          />

          <div ref={detalleRef} className="mrp-ancla">
            {elegido ? (
              <DetalleCarbono
                key={elegido.id}
                calculo={elegido}
                cargando={!detalles[elegido.id] && !fallidos.has(elegido.id)}
                onCerrar={() => setSeleccionado(null)}
              />
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}
