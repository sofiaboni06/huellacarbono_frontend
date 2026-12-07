import { Check, LogOut } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import PlantillaVista, { useAviso } from '../../components/layout/PlantillaVista'
import MarcoCarbono from '../Calculos/components/MarcoCarbono'
import Bienvenida from './components/Bienvenida'
import Conversacion from './components/Conversacion'
import Diagnostico from './components/Diagnostico'
import Preparacion from './components/Preparacion'
import type { PasoAsistente } from './motor/tipos'
import { useAsistente } from './useAsistente'
import './Asistente.css'

const PASOS: { id: PasoAsistente; etiqueta: string }[] = [
  { id: 'conversacion', etiqueta: 'Conversación' },
  { id: 'diagnostico', etiqueta: 'Diagnóstico' },
  { id: 'preparacion', etiqueta: 'Inventario' },
]

/**
 * Procedimiento 2: asistente guiado de caracterización. Vive aparte de la
 * calculadora clásica y no la modifica; solo lee sus catálogos.
 */
export default function Asistente() {
  const estado = useAsistente()
  const avisar = useAviso()
  const { actual } = estado
  const indicePaso = actual ? PASOS.findIndex((paso) => paso.id === actual.paso) : -1

  function salir() {
    estado.salir()
    avisar('Caracterización guardada. Puedes retomarla cuando quieras.', 'exito')
  }

  return (
    <PlantillaVista titulo="HuellaVerde — Guía de caracterización" className="asi">
      <div className="asi-panel">
        <MarcoCarbono>
          <PageHeader
            titulo="Guía de caracterización"
            subtitulo="Conversa con el asistente para identificar tus fuentes de emisión y preparar el inventario, sin formularios largos."
          />
        </MarcoCarbono>

        <div className="asi-lienzo">
          {actual ? (
            <nav className="asi-pasos" aria-label="Pasos del asistente">
              <ol>
                {PASOS.map((paso, indice) => {
                  const hecho = indice < indicePaso
                  const actualPaso = indice === indicePaso
                  return (
                    <li key={paso.id} className={`${hecho ? 'hecho' : ''} ${actualPaso ? 'actual' : ''}`} aria-current={actualPaso ? 'step' : undefined}>
                      {hecho ? (
                        <button
                          type="button"
                          onClick={() => estado.irA(paso.id, `Volvió al paso «${paso.etiqueta}».`)}
                        >
                          <span className="asi-paso-num">
                            <Check size={13} strokeWidth={3} aria-hidden="true" />
                          </span>
                          {paso.etiqueta}
                        </button>
                      ) : (
                        <span>
                          <span className="asi-paso-num">{indice + 1}</span>
                          {paso.etiqueta}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ol>
              <button type="button" className="asi-boton asi-boton--texto" onClick={salir}>
                <LogOut size={15} aria-hidden="true" />
                Guardar y salir
              </button>
            </nav>
          ) : null}

          {!actual ? (
            <Bienvenida
              borradores={estado.borradores}
              onElegir={estado.iniciar}
              onContinuar={estado.continuar}
              onEliminar={(id) => {
                estado.eliminar(id)
                avisar('Se eliminó la caracterización guardada.', 'info')
              }}
            />
          ) : actual.paso === 'conversacion' ? (
            <Conversacion estado={estado} />
          ) : actual.paso === 'diagnostico' ? (
            <Diagnostico estado={estado} />
          ) : (
            <Preparacion estado={estado} />
          )}
        </div>
      </div>
    </PlantillaVista>
  )
}
