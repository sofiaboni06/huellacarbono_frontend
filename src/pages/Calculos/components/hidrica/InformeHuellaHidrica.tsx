import { BarChart3, FileSpreadsheet, FileText, Sparkles } from 'lucide-react'
import type { ModeloInformeHidrico } from '../../informeHidrico'
import { formatearVolumenHidrico } from '../../informeHidrico'
import './resultadosHidricos.css'

interface Props {
  modelo: ModeloInformeHidrico
}

export default function InformeHuellaHidrica({ modelo }: Props) {
  const maximo = Math.max(1, ...modelo.componentes.map((componente) => componente.valor))
  const formato = modelo.opciones.formato === 'excel' ? 'Excel (.xls)' : 'PDF'

  return (
    <section className="hidrica-informe" aria-label="Vista previa del informe de huella hídrica">
      <header className="hidrica-informe__cabecera">
        <span className="hidrica-informe__icono" aria-hidden="true">
          {modelo.opciones.formato === 'excel' ? (
            <FileSpreadsheet size={19} strokeWidth={2.2} />
          ) : (
            <FileText size={19} strokeWidth={2.2} />
          )}
        </span>
        <div>
          <p className="hidrica-kicker">Vista previa</p>
          <h3>Informe de huella hídrica</h3>
          <p>
            {modelo.organizacion} · {modelo.periodo} · {modelo.sede}
          </p>
        </div>
        <span key={formato} className="hidrica-informe__formato">
          {formato}
        </span>
      </header>

      <div className="hidrica-informe__totales">
        {modelo.componentes
          .filter((componente) => componente.id !== 'total')
          .map((componente) => (
            <div key={componente.id} className="hidrica-informe__total">
              <span>{componente.etiqueta}</span>
              <strong>{formatearVolumenHidrico(componente.valor, modelo.unidad)}</strong>
              <div className="hidrica-informe__barra" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.min(100, (componente.valor / maximo) * 100)}%`,
                    background: componente.color,
                  }}
                />
              </div>
            </div>
          ))}
      </div>

      <div className="hidrica-informe__detalles">
        <div>
          <span>Estado</span>
          <strong>{modelo.estado.etiqueta}</strong>
        </div>
        <div>
          <span>Metodología</span>
          <strong>{modelo.versionMetodologica}</strong>
        </div>
        <div>
          <span>Fecha del cálculo</span>
          <strong>{modelo.fechaCalculo}</strong>
        </div>
        <div>
          <span>Secciones</span>
          <strong>{modelo.secciones.length}</strong>
        </div>
      </div>

      <div className="hidrica-informe__contenido">
        <div className="hidrica-informe__contenido-cabecera">
          <Sparkles size={15} strokeWidth={2.2} aria-hidden="true" />
          <strong>El documento incluirá</strong>
        </div>
        <ul>
          {modelo.secciones.map((seccion) => (
            <li key={seccion}>{tituloDeSeccion(seccion)}</li>
          ))}
        </ul>
        <div className="hidrica-informe__opciones">
          <span>
            <CalculatorIcon /> {modelo.opciones.incluirFormulas ? 'Con fórmulas' : 'Sin fórmulas'}
          </span>
          <span>
            <BarChart3 size={14} strokeWidth={2.2} aria-hidden="true" />
            {modelo.opciones.incluirGraficas ? 'Con gráficos' : 'Sin gráficos'}
          </span>
        </div>
      </div>

      {modelo.notas.length > 0 ? (
        <p className="hidrica-informe__nota">
          Incluye {modelo.notas.length} observación{modelo.notas.length === 1 ? '' : 'es'} sobre
          datos pendientes o del cálculo.
        </p>
      ) : null}

      <p className="hidrica-informe__pie">
        Huella total: {formatearVolumenHidrico(modelo.total, modelo.unidad)} · Estado:{' '}
        {modelo.estado.etiqueta}
      </p>
    </section>
  )
}

function tituloDeSeccion(id: string): string {
  const etiquetas: Record<string, string> = {
    resumen: 'Resumen general',
    verde: 'Huella verde',
    azul: 'Huella azul',
    gris: 'Huella gris',
    productos: 'Productos (huella indirecta)',
    consumoFisico: 'Consumo físico',
    extracciones: 'Extracciones',
    retornos: 'Retornos',
    directa: 'Huella directa',
    indirecta: 'Huella indirecta',
    desglose: 'Desglose completo',
    trazabilidad: 'Trazabilidad y fórmulas',
    metodologia: 'Metodología',
  }
  return etiquetas[id] ?? id
}

function CalculatorIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <line x1="8" y1="11" x2="8" y2="11" />
      <line x1="12" y1="11" x2="12" y2="11" />
      <line x1="16" y1="11" x2="16" y2="11" />
      <line x1="8" y1="16" x2="8" y2="16" />
      <line x1="12" y1="16" x2="12" y2="16" />
      <line x1="16" y1="16" x2="16" y2="16" />
    </svg>
  )
}
