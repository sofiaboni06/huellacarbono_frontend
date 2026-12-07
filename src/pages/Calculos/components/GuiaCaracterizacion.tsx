import { useMemo, useState } from 'react'
import { AlertTriangle, Check, ChevronDown, CircleSlash, Sparkles } from 'lucide-react'
import { fuentesConfirmadas } from '../../Asistente/guia'
import { mapearACatalogo } from '../../Asistente/motor/catalogo'
import type { CoincidenciaCatalogo } from '../../Asistente/motor/catalogo'
import type { Caracterizacion } from '../../Asistente/motor/tipos'
import type { OpcionesPapel } from '../../../services/papelesService'
import './GuiaCaracterizacion.css'

interface Props {
  guia: Caracterizacion
  opciones: OpcionesPapel
  /** Códigos de actividad de emisión que ya tienen al menos un registro activo. */
  actividadesRegistradas: ReadonlySet<string>
  /** Lleva el alcance y la actividad al formulario; la persona sigue eligiendo fuente y dato. */
  onAplicar: (alcanceId: string, actividadId: string) => void
}

/**
 * Panel de la guía dentro del Procedimiento (paso 2). Solo muestra lo que la
 * persona confirmó en el asistente y lo que existe en el catálogo; no crea ni
 * selecciona nada por su cuenta.
 */
export default function GuiaCaracterizacion({ guia, opciones, actividadesRegistradas, onAplicar }: Props) {
  const [abierta, setAbierta] = useState(true)
  const coincidencias = useMemo(
    () => mapearACatalogo(fuentesConfirmadas(guia), opciones),
    [guia, opciones],
  )

  if (coincidencias.length === 0) return null

  const conDatos = (coincidencia: CoincidenciaCatalogo) =>
    coincidencia.actividades.some((actividad) => actividadesRegistradas.has(actividad.codigo))
  const registradas = coincidencias.filter(conDatos).length

  function aplicar(actividadId: string) {
    const actividad = opciones.actividadesEmision.find((item) => item.id === actividadId)
    if (!actividad) return
    onAplicar(actividad.alcanceId, actividad.id)
    window.setTimeout(() => {
      document.getElementById('papel-actividad-emision')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 60)
  }

  return (
    <section className="cal-guia" aria-labelledby="cal-guia-titulo">
      <button
        type="button"
        className="cal-guia-cab"
        aria-expanded={abierta}
        onClick={() => setAbierta((valor) => !valor)}
      >
        <span className="cal-guia-icono" aria-hidden="true">
          <Sparkles size={18} />
        </span>
        <span className="cal-guia-titulos">
          <strong id="cal-guia-titulo">Tu guía de caracterización</strong>
          <small>
            {registradas} de {coincidencias.length} fuentes con datos registrados
          </small>
        </span>
        <ChevronDown size={18} aria-hidden="true" className={abierta ? 'cal-guia-giro' : ''} />
      </button>

      {abierta ? (
        <div className="cal-guia-cuerpo">
          <p>
            Estas son las fuentes que confirmaste en la guía. Elige una actividad para llevar su alcance al formulario;
            la fuente y la cantidad las completas tú.
          </p>
          <ul>
            {coincidencias.map((coincidencia) => {
              const hecha = conDatos(coincidencia)
              return (
                <li key={coincidencia.fuenteId} className={hecha ? 'hecha' : ''}>
                  <div className="cal-guia-fila">
                    <span className="cal-guia-estado" aria-hidden="true">
                      {hecha ? (
                        <Check size={14} strokeWidth={3} />
                      ) : coincidencia.estado === 'sin_coincidencia' ? (
                        <CircleSlash size={14} />
                      ) : coincidencia.estado === 'revisar_alcance' ? (
                        <AlertTriangle size={14} />
                      ) : null}
                    </span>
                    <strong>{coincidencia.nombre}</strong>
                    {coincidencia.alcance ? <span className="cal-guia-alcance">Alcance {coincidencia.alcance}</span> : null}
                    {hecha ? <span className="cal-guia-ok">Con datos</span> : null}
                  </div>

                  {coincidencia.actividades.length > 0 ? (
                    <div className="cal-guia-acciones">
                      {coincidencia.actividades.map((actividad) => (
                        <button
                          key={actividad.id}
                          type="button"
                          className="cal-guia-chip"
                          onClick={() => aplicar(actividad.id)}
                          title="Llevar al formulario"
                        >
                          {actividad.nombre}
                          {actividad.alcance ? <small> · A{actividad.alcance}</small> : null}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {coincidencia.avisos.map((aviso) => (
                    <p key={aviso} className="cal-guia-aviso">
                      {aviso}
                    </p>
                  ))}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
