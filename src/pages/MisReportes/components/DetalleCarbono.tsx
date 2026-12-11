import { useState } from 'react'
import { Cloud, ListTree, X } from 'lucide-react'
import type { CalculoCarbono } from '../../../services/calculosService'
import { colorSerie, formatoCantidad, formatoDecimal, formatoFechaHora, SIN_DATO, UNIDAD_CARBONO } from '../../Reportes/estadisticasFormato'
import { agruparCarbono, aNumero, DIMENSIONES_CARBONO, etiquetaEstado } from '../misReportesDatos'
import type { DimensionCarbono } from '../misReportesDatos'
import PanelGrafico from './PanelGrafico'

const MAX_LINEAS = 12

export default function DetalleCarbono({
  calculo,
  cargando,
  onCerrar,
}: {
  calculo: CalculoCarbono
  cargando: boolean
  onCerrar: () => void
}) {
  const [dimension, setDimension] = useState<DimensionCarbono>('porAlcance')
  const puntos = agruparCarbono([calculo], dimension, 8).map((punto, indice) => ({ ...punto, color: colorSerie(indice) }))
  const lineas = [...calculo.lineas]
    .sort((a, b) => (aNumero(b.valorCo2e) ?? 0) - (aNumero(a.valorCo2e) ?? 0))
    .slice(0, MAX_LINEAS)
  const intensidad = aNumero(calculo.intensidadCo2e)

  return (
    <section className="mrp-detalle" aria-labelledby="mrp-detalle-carbono" aria-busy={cargando}>
      <header className="mrp-detalle-cabecera">
        <span className="mrp-detalle-icono" aria-hidden="true">
          <Cloud size={18} strokeWidth={2.2} />
        </span>
        <div>
          <p className="mrp-detalle-sobre">Cálculo #{calculo.id} · {etiquetaEstado(calculo.estado)}</p>
          <h2 id="mrp-detalle-carbono">{calculo.periodoNombre || 'Sin periodo'}</h2>
          <p>
            {[calculo.organizacionNombre, calculo.metodologiaNombre, calculo.numeroVersion, formatoFechaHora(calculo.fechaCalculo)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <button type="button" className="mrp-cerrar" onClick={onCerrar} aria-label="Cerrar detalle del cálculo">
          <X size={16} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </header>

      <dl className="mrp-detalle-cifras">
        <div>
          <dt>Total</dt>
          <dd>{formatoCantidad(calculo.toneladasCo2e, UNIDAD_CARBONO, 3)}</dd>
        </div>
        <div>
          <dt>Intensidad</dt>
          <dd>
            {intensidad === null
              ? SIN_DATO
              : `${formatoDecimal(calculo.intensidadCo2e, 4)} ${calculo.unidadResultado || ''}${calculo.unidadFuncional ? ` / ${calculo.unidadFuncional}` : ''}`}
          </dd>
        </div>
        <div>
          <dt>Líneas calculadas</dt>
          <dd>{cargando ? '…' : calculo.lineas.length}</dd>
        </div>
        <div>
          <dt>Datos omitidos</dt>
          <dd>{cargando ? '…' : calculo.omitidos.length}</dd>
        </div>
      </dl>

      <div className="mrp-detalle-rejilla">
        <PanelGrafico
          id="mrp-detalle-carbono-grafico"
          titulo="Desglose del cálculo"
          descripcion="Cambia la dimensión y la forma del gráfico."
          icono={ListTree}
          formas={['dona', 'pastel', 'barras', 'horizontal'] as const}
          formaInicial="dona"
          unidad={UNIDAD_CARBONO}
          datos={{ tipo: 'serie', puntos, totalCentro: formatoDecimal(calculo.toneladasCo2e) }}
          cargando={cargando}
          vacio={!cargando && !puntos.length ? 'Este cálculo no trae desglose.' : null}
          extra={
            <select
              className="vst-select mrp-dimension"
              aria-label="Dimensión del desglose"
              value={dimension}
              onChange={(evento) => setDimension(evento.target.value as DimensionCarbono)}
            >
              {DIMENSIONES_CARBONO.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  Por {opcion.etiqueta.toLowerCase()}
                </option>
              ))}
            </select>
          }
        />

        <div className="mrp-lineas">
          <h3>Principales líneas de emisión</h3>
          {cargando ? (
            <p className="est-vacio" role="status">Cargando líneas…</p>
          ) : lineas.length ? (
            <ol>
              {lineas.map((linea) => (
                <li key={linea.id}>
                  <span className="mrp-linea-textos">
                    <b>{linea.actividadNombre || linea.actividadEmisionNombre || 'Actividad'}</b>
                    <small>
                      {[linea.alcanceNombre, linea.fuenteNombre, linea.gasCalculado].filter(Boolean).join(' · ')}
                    </small>
                  </span>
                  <span className="mrp-linea-valor">
                    {formatoDecimal(linea.valorCo2e, 3)} {linea.unidad}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="est-vacio">Sin líneas registradas.</p>
          )}
        </div>
      </div>
    </section>
  )
}
