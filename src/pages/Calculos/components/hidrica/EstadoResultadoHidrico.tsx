import { AlertTriangle, CheckCircle2, CircleHelp, FileWarning, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico } from '../../../../types/hidricosCalculo'
import {
  evaluarEstadoHidrico,
  fechaHoraHidrica,
  type EstadoHidricoId,
} from '../../informeHidrico'
import './resultadosHidricos.css'

interface Props {
  resultado: CalculoHidrico
  registros: RegistroDatoHidrico[]
}

const ESTADOS: {
  id: EstadoHidricoId
  etiqueta: string
  descripcion: string
  icono: ReactNode
}[] = [
  {
    id: 'calculado',
    etiqueta: 'Calculado',
    descripcion: 'Todas las líneas y registros están validados.',
    icono: <CheckCircle2 size={16} strokeWidth={2.3} />,
  },
  {
    id: 'parcial',
    etiqueta: 'Parcial',
    descripcion: 'Hay resultados, pero algunos datos siguen pendientes.',
    icono: <Info size={16} strokeWidth={2.3} />,
  },
  {
    id: 'pendiente',
    etiqueta: 'Pendiente de información',
    descripcion: 'Falta información para completar el cálculo.',
    icono: <CircleHelp size={16} strokeWidth={2.3} />,
  },
  {
    id: 'sin-datos',
    etiqueta: 'Sin datos calculables',
    descripcion: 'No hay líneas ni totales para este periodo.',
    icono: <FileWarning size={16} strokeWidth={2.3} />,
  },
  {
    id: 'error',
    etiqueta: 'Error de cálculo',
    descripcion: 'El motor reportó un error al procesar los datos.',
    icono: <AlertTriangle size={16} strokeWidth={2.3} />,
  },
]

export default function EstadoResultadoHidrico({ resultado, registros }: Props) {
  const estado = evaluarEstadoHidrico(resultado, registros)

  return (
    <div className="hidrica-estado-panel">
      <header className={`hidrica-estado-panel__cabecera hidrica-tono--${estado.tono}`}>
        <span className="hidrica-estado-panel__icono" aria-hidden="true">
          {ESTADOS.find((item) => item.id === estado.id)?.icono}
        </span>
        <div>
          <p className="hidrica-kicker">Estado del resultado</p>
          <h3>{estado.etiqueta}</h3>
          <p>{estado.descripcion}</p>
        </div>
      </header>

      <div className="hidrica-estado-panel__meta">
        <div>
          <span>Fecha del cálculo</span>
          <strong>{fechaHoraHidrica(resultado.fechaCalculo)}</strong>
        </div>
        <div>
          <span>Líneas de resultado</span>
          <strong>{resultado.resultados.length}</strong>
        </div>
        <div>
          <span>Registros capturados</span>
          <strong>{registros.length}</strong>
        </div>
        <div>
          <span>Motor</span>
          <strong>{resultado.versionMotor || '—'}</strong>
        </div>
      </div>

      {estado.problemas.length > 0 ? (
        <section className="hidrica-estado-panel__pendientes" aria-label="Datos pendientes">
          <h4>Datos pendientes o por revisar</h4>
          <ul>
            {estado.problemas.map((problema, indice) => (
              <li key={`${problema}-${indice}`}>
                <AlertTriangle size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>{problema}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="hidrica-estado-panel__ok">
          <CheckCircle2 size={15} strokeWidth={2.3} aria-hidden="true" />
          No se encontraron datos pendientes en los registros usados por el cálculo.
        </p>
      )}

      <section className="hidrica-estado-panel__leyenda" aria-label="Estados posibles">
        <h4>Estados posibles del resultado</h4>
        <ul>
          {ESTADOS.map((item) => (
            <li
              key={item.id}
              className={item.id === estado.id ? 'activo' : ''}
              aria-current={item.id === estado.id ? 'true' : undefined}
            >
              <span aria-hidden="true">{item.icono}</span>
              <div>
                <strong>{item.etiqueta}</strong>
                <p>{item.descripcion}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
