import { Droplets, ListTree, X } from 'lucide-react'
import type { CalculoHidrico } from '../../../types/hidricosCalculo'
import { colorSerie, formatoCantidad, formatoDecimal, formatoFechaHora, formatoPorcentaje } from '../../Reportes/estadisticasFormato'
import { aNumero, composicionHidrica, etiquetaEstado, resultadosPorComponente } from '../misReportesDatos'
import PanelGrafico from './PanelGrafico'

const MAX_RESULTADOS = 12

export default function DetalleHidrico({ calculo, onCerrar }: { calculo: CalculoHidrico; onCerrar: () => void }) {
  const unidad = calculo.unidadResultadoSimbolo || 'm³'
  const composicion = composicionHidrica([calculo])
  const componentes = resultadosPorComponente(calculo).map((p, i) => ({ ...p, color: colorSerie(i) }))
  const resultados = [...calculo.resultados]
    .sort((a, b) => (aNumero(b.valor) ?? 0) - (aNumero(a.valor) ?? 0))
    .slice(0, MAX_RESULTADOS)

  return (
    <section className="mrp-detalle mrp-detalle--agua" aria-labelledby="mrp-detalle-hidrico">
      <header className="mrp-detalle-cabecera">
        <span className="mrp-detalle-icono" aria-hidden="true">
          <Droplets size={18} strokeWidth={2.2} />
        </span>
        <div>
          <p className="mrp-detalle-sobre">Cálculo #{calculo.id} · {etiquetaEstado(calculo.estado)}</p>
          <h2 id="mrp-detalle-hidrico">{calculo.periodoNombre || 'Sin periodo'}</h2>
          <p>
            {calculo.organizacionNombre}
            {calculo.sedeNombre ? ` · ${calculo.sedeNombre}` : ' · Toda la organización'} ·{' '}
            {calculo.metodologiaNombre || 'Metodología'} · {formatoFechaHora(calculo.fechaCalculo)}
          </p>
        </div>
        <button type="button" className="mrp-cerrar" onClick={onCerrar} aria-label="Cerrar detalle del cálculo">
          <X size={16} strokeWidth={2.4} aria-hidden="true" />
        </button>
      </header>

      <dl className="mrp-detalle-cifras">
        <div>
          <dt>Huella total</dt>
          <dd>{formatoCantidad(calculo.totalHuella, unidad)}</dd>
        </div>
        <div>
          <dt>Consumo físico</dt>
          <dd>{formatoCantidad(calculo.totalConsumoFisico, unidad)}</dd>
        </div>
        <div>
          <dt>Agua azul</dt>
          <dd>
            {formatoCantidad(calculo.totalAzul, unidad)}
            {calculo.porcentajeAzul !== null ? <small> · {formatoPorcentaje(calculo.porcentajeAzul)}</small> : null}
          </dd>
        </div>
        <div>
          <dt>Agua verde</dt>
          <dd>
            {formatoCantidad(calculo.totalVerde, unidad)}
            {calculo.porcentajeVerde !== null ? <small> · {formatoPorcentaje(calculo.porcentajeVerde)}</small> : null}
          </dd>
        </div>
      </dl>

      <div className="mrp-detalle-rejilla">
        <PanelGrafico
          id="mrp-detalle-hidrico-composicion"
          titulo="Azul, verde y gris"
          descripcion="Composición de la huella de este cálculo."
          icono={Droplets}
          formas={['dona', 'pastel', 'barras'] as const}
          formaInicial="dona"
          unidad={unidad}
          datos={{ tipo: 'serie', puntos: composicion, totalCentro: formatoDecimal(calculo.totalHuella) }}
          vacio={composicion.some((p) => p.valor) ? null : 'Este cálculo no trae componentes.'}
        />
        <PanelGrafico
          id="mrp-detalle-hidrico-componentes"
          titulo="Resultados por componente"
          descripcion="Suma de las líneas del motor de cálculo."
          icono={ListTree}
          formas={['horizontal', 'barras', 'dona'] as const}
          formaInicial="horizontal"
          unidad={unidad}
          datos={{ tipo: 'serie', puntos: componentes }}
          vacio={componentes.length ? null : 'Sin resultados registrados.'}
        />
      </div>

      {resultados.length ? (
        <div className="mrp-lineas">
          <h3>Principales resultados</h3>
          <ol>
            {resultados.map((linea) => (
              <li key={linea.id}>
                <span className="mrp-linea-textos">
                  <b>{linea.componenteNombre || linea.actividadNombre || linea.modalidad}</b>
                  <small>
                    {[linea.modalidad === 'INDIRECTO' ? 'Indirecto' : 'Directo', linea.actividadNombre, linea.productoNombre]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
                <span className="mrp-linea-valor">
                  {formatoDecimal(linea.valor, 3)} {linea.unidadSimbolo || unidad}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  )
}
