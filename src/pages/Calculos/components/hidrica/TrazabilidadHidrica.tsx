import { BookOpen, Calculator, FunctionSquare } from 'lucide-react'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico } from '../../../../types/hidricosCalculo'
import {
  construirTrazabilidad,
  emparejarRegistrosHidricos,
  type ContextoInformeHidrico,
} from '../../informeHidrico'
import './resultadosHidricos.css'

interface Props {
  resultado: CalculoHidrico
  registros: RegistroDatoHidrico[]
  contexto?: ContextoInformeHidrico
}

export default function TrazabilidadHidrica({ resultado, registros, contexto = {} }: Props) {
  const emparejados = emparejarRegistrosHidricos(resultado.resultados, registros)
  const lineas = construirTrazabilidad(resultado, emparejados, contexto)

  return (
    <div className="hidrica-trazabilidad">
      <header className="hidrica-trazabilidad__cabecera">
        <span className="hidrica-trazabilidad__icono" aria-hidden="true">
          <Calculator size={18} strokeWidth={2.2} />
        </span>
        <div>
          <h3>Trazabilidad del cálculo</h3>
          <p>
            Cada línea muestra la fórmula aplicada, las cantidades originales y normalizadas, el
            parámetro, el factor y la fuente bibliográfica utilizada.
          </p>
        </div>
      </header>

      {lineas.length === 0 ? (
        <p className="hidrica-analisis__vacio">El cálculo no devolvió líneas de trazabilidad.</p>
      ) : (
        <ul className="hidrica-trazabilidad__lista">
          {lineas.map((linea) => (
            <li key={linea.id} className="hidrica-trazabilidad__linea">
              <header className="hidrica-trazabilidad__linea-cabecera">
                <div>
                  <div className="hidrica-trazabilidad__chips">
                    <span className="hidrica-tipo">{linea.componente}</span>
                    <span className="hidrica-tipo hidrica-tipo--producto">{linea.versionMetodologica}</span>
                  </div>
                  <h4>{linea.concepto}</h4>
                </div>
                <p>
                  {linea.valor} <small>{linea.unidad}</small>
                </p>
              </header>

              <div className="hidrica-trazabilidad__formula">
                <FunctionSquare size={15} strokeWidth={2.2} aria-hidden="true" />
                <div>
                  <span>Fórmula aplicada</span>
                  <code>{linea.formula}</code>
                </div>
              </div>

              <dl className="hidrica-trazabilidad__grid">
                <div>
                  <dt>Cantidad original</dt>
                  <dd>{linea.cantidadOriginal}</dd>
                </div>
                <div>
                  <dt>Unidad original</dt>
                  <dd>{linea.unidadOriginal}</dd>
                </div>
                <div>
                  <dt>Cantidad normalizada</dt>
                  <dd>{linea.cantidadNormalizada}</dd>
                </div>
                <div>
                  <dt>Parámetro utilizado</dt>
                  <dd>{linea.parametro}</dd>
                </div>
                <div>
                  <dt>Factor aplicado</dt>
                  <dd>{linea.factor}</dd>
                </div>
                <div>
                  <dt>Año de referencia</dt>
                  <dd>{linea.anioReferencia}</dd>
                </div>
                <div className="hidrica-trazabilidad__grid-ancho">
                  <dt>
                    <BookOpen size={12} strokeWidth={2.2} aria-hidden="true" /> Fuente bibliográfica
                  </dt>
                  <dd>{linea.fuente}</dd>
                </div>
                <div className="hidrica-trazabilidad__grid-ancho">
                  <dt>Versión metodológica</dt>
                  <dd>{linea.versionMetodologica}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
