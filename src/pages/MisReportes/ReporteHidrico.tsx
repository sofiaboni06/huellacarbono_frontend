import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Building2, ChartColumnStacked, ChartLine, Droplets } from 'lucide-react'
import { ErrorApi } from '../../services/api'
import { listarCalculosHidricos } from '../../services/hidricosService'
import type { CalculoHidrico } from '../../types/hidricosCalculo'
import { colorSerie, formatoDecimal, formatoFechaHora } from '../Reportes/estadisticasFormato'
import {
  aCsv,
  COLORES_AGUA,
  composicionHidrica,
  composicionPorCalculo,
  etiquetaEstado,
  evolucionHidrica,
  filtrarCalculos,
  FILTROS_VACIOS,
  hidricaPorSede,
  opcionesFiltros,
  resumenHidrico,
  SERIES_AGUA,
  unidadHidrica,
} from './misReportesDatos'
import type { FiltrosReporte } from './misReportesDatos'
import DetalleHidrico from './components/DetalleHidrico'
import FiltrosMisReportes from './components/FiltrosMisReportes'
import PanelGrafico from './components/PanelGrafico'
import ResumenReporte from './components/ResumenReporte'
import TablaCalculos from './components/TablaCalculos'
import type { ColumnaTabla } from './components/TablaCalculos'

function columnas(unidad: string): ColumnaTabla<CalculoHidrico>[] {
  return [
    { clave: 'fecha', titulo: 'Fecha', celda: (c) => formatoFechaHora(c.fechaCalculo) },
    { clave: 'organizacion', titulo: 'Organización', celda: (c) => c.organizacionNombre },
    { clave: 'sede', titulo: 'Sede', celda: (c) => c.sedeNombre || 'Toda la organización' },
    { clave: 'periodo', titulo: 'Periodo', celda: (c) => c.periodoNombre },
    {
      clave: 'estado',
      titulo: 'Estado',
      celda: (c) => <span className={`mrp-chip mrp-chip--${c.estado.toLowerCase()}`}>{etiquetaEstado(c.estado)}</span>,
    },
    { clave: 'azul', titulo: 'Azul', numerica: true, celda: (c) => formatoDecimal(c.totalAzul) },
    { clave: 'verde', titulo: 'Verde', numerica: true, celda: (c) => formatoDecimal(c.totalVerde) },
    { clave: 'gris', titulo: 'Gris', numerica: true, celda: (c) => formatoDecimal(c.totalGris) },
    { clave: 'total', titulo: `Total ${unidad}`, numerica: true, celda: (c) => formatoDecimal(c.totalHuella) },
  ]
}

export default function ReporteHidrico() {
  const [calculos, setCalculos] = useState<CalculoHidrico[] | null>(null)
  const [error, setError] = useState('')
  const [filtros, setFiltros] = useState<FiltrosReporte>(FILTROS_VACIOS)
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const detalleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let vivo = true
    listarCalculosHidricos()
      .then((lista) => {
        if (vivo) setCalculos(lista)
      })
      .catch((causa: unknown) => {
        if (!vivo) return
        setCalculos([])
        setError(causa instanceof ErrorApi ? causa.message : 'No se pudieron cargar tus cálculos hídricos.')
      })
    return () => {
      vivo = false
    }
  }, [])

  const todos = useMemo(() => calculos ?? [], [calculos])
  const filtrados = useMemo(() => filtrarCalculos(todos, filtros), [todos, filtros])
  const opciones = useMemo(() => opcionesFiltros(todos, filtros.organizacionId), [todos, filtros.organizacionId])
  const unidad = unidadHidrica(todos)
  const resumen = resumenHidrico(filtrados)
  const evolucion = evolucionHidrica(filtrados)
  const composicion = composicionHidrica(filtrados)
  const sedes = hidricaPorSede(filtrados, 8).map((p, i) => ({ ...p, color: colorSerie(i) }))
  const porCalculo = composicionPorCalculo(filtrados)
  const filasTabla = [...filtrados].reverse()
  const elegido = seleccionado ? todos.find((c) => c.id === seleccionado) ?? null : null
  const totalComposicion = composicion.reduce((suma, p) => suma + (p.valor ?? 0), 0)

  const seleccionar = (id: string) => {
    setSeleccionado(id)
    window.requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  if (calculos === null) {
    return (
      <p className="est-vacio" role="status">
        Cargando tus cálculos hídricos…
      </p>
    )
  }

  return (
    <div className="mrp-reporte mrp-reporte--agua">
      {error ? (
        <p className="est-error" role="alert">
          <AlertTriangle size={16} strokeWidth={2.4} aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <FiltrosMisReportes
        prefijo="mrp-hidrica"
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
          Aún no has realizado cálculos de huella hídrica. Cuando calcules un periodo, sus reportes aparecerán aquí.
        </p>
      ) : (
        <>
          <ResumenReporte resumen={resumen} unidad={unidad} nombreTotal="Huella hídrica acumulada" />

          <div className="mrp-rejilla">
            <PanelGrafico
              id="mrp-hidrica-evolucion"
              titulo="Evolución de la huella hídrica"
              descripcion={`Huella total (${unidad}) de cada cálculo, en orden cronológico.`}
              icono={ChartLine}
              className="mrp-panel--ancho"
              formas={['linea', 'area', 'barras'] as const}
              formaInicial="area"
              unidad={unidad}
              datos={{ tipo: 'serie', puntos: evolucion, color: COLORES_AGUA.azul, nombreSerie: 'Huella hídrica' }}
              vacio={evolucion.length ? null : 'Sin cálculos para graficar.'}
            />
            <PanelGrafico
              id="mrp-hidrica-composicion"
              titulo="Agua azul, verde y gris"
              descripcion="Composición sumada de los cálculos filtrados."
              icono={Droplets}
              formas={['dona', 'pastel', 'barras'] as const}
              formaInicial="dona"
              unidad={unidad}
              datos={{ tipo: 'serie', puntos: composicion, totalCentro: formatoDecimal(String(totalComposicion)) }}
              vacio={totalComposicion > 0 ? null : 'Tus cálculos no traen componentes azul, verde o gris.'}
            />
            <PanelGrafico
              id="mrp-hidrica-sedes"
              titulo="Huella por sede"
              descripcion="Sedes con mayor huella; el resto se agrupa en «Otras»."
              icono={Building2}
              formas={['horizontal', 'barras', 'dona', 'pastel'] as const}
              formaInicial="horizontal"
              unidad={unidad}
              datos={{ tipo: 'serie', puntos: sedes, nombreSerie: 'Huella hídrica' }}
              vacio={sedes.length ? null : 'Sin sedes con resultado.'}
            />
            <PanelGrafico
              id="mrp-hidrica-comparativa"
              titulo="Composición en cada cálculo"
              descripcion="Cómo cambia la mezcla de agua entre periodos."
              icono={ChartColumnStacked}
              className="mrp-panel--ancho"
              formas={['apiladas', 'barras', 'linea', 'area'] as const}
              formaInicial="apiladas"
              unidad={unidad}
              datos={{ tipo: 'comparativa', filas: porCalculo, series: SERIES_AGUA }}
              vacio={totalComposicion > 0 ? null : 'Tus cálculos no traen componentes azul, verde o gris.'}
            />
          </div>

          <TablaCalculos
            id="mrp-hidrica-tabla"
            titulo="Detalle de tus cálculos"
            descripcion="Elige un cálculo para ver su composición y sus resultados."
            filas={filasTabla}
            columnas={columnas(unidad)}
            seleccionado={seleccionado}
            onSeleccionar={seleccionar}
            etiquetaFila={(c) => `Ver detalle del cálculo de ${c.periodoNombre}`}
            nombreCsv="mis-calculos-hidricos.csv"
            csv={() =>
              aCsv(
                ['Id', 'Fecha', 'Organización', 'Sede', 'Periodo', 'Estado', 'Azul', 'Verde', 'Gris', `Total ${unidad}`],
                filasTabla.map((c) => [
                  c.id,
                  c.fechaCalculo,
                  c.organizacionNombre,
                  c.sedeNombre ?? 'Toda la organización',
                  c.periodoNombre,
                  etiquetaEstado(c.estado),
                  c.totalAzul,
                  c.totalVerde,
                  c.totalGris,
                  c.totalHuella,
                ]),
              )
            }
          />

          <div ref={detalleRef} className="mrp-ancla">
            {elegido ? <DetalleHidrico key={elegido.id} calculo={elegido} onCerrar={() => setSeleccionado(null)} /> : null}
          </div>
        </>
      )}
    </div>
  )
}
