import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Building2, CalendarRange, Check, Home, Landmark, Play, Trash2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ENTIDADES, infoEntidad } from '../motor/conocimiento'
import { progreso } from '../motor/conversacion'
import type { Caracterizacion, TipoEntidad } from '../motor/tipos'
import { CurvasAmbientales, IlustracionEntidad } from './Ilustraciones'

const ICONOS: Record<TipoEntidad, LucideIcon> = {
  hogar: Home,
  empresa: Building2,
  organizacion: Landmark,
  proyecto: CalendarRange,
}

const PASOS_ETIQUETA = { conversacion: 'Conversación', diagnostico: 'Diagnóstico', preparacion: 'Preparación' } as const

function fechaCorta(iso: string): string {
  const fecha = new Date(iso)
  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

interface BienvenidaProps {
  borradores: Caracterizacion[]
  onElegir: (tipo: TipoEntidad) => void
  onContinuar: (id: string) => void
  onEliminar: (id: string) => void
}

export default function Bienvenida({ borradores, onElegir, onContinuar, onEliminar }: BienvenidaProps) {
  const [elegido, setElegido] = useState<TipoEntidad | null>(null)
  const temporizador = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  function elegir(tipo: TipoEntidad) {
    if (elegido) return
    setElegido(tipo)
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    temporizador.current = window.setTimeout(() => onElegir(tipo), reducido ? 0 : 520)
  }

  return (
    <div className={`asi-bienvenida ${elegido ? 'asi-bienvenida--saliendo' : ''}`}>
      <header className="asi-hero">
        <div className="asi-hero-texto">
          <p className="asi-eyebrow">Guía · Asistente de caracterización</p>
          <h2>Vamos a conocer tu huella de carbono</h2>
          <p className="asi-lead">
            Cuéntanos qué quieres medir y cómo funciona tu organización. Te ayudaremos a identificar las actividades que
            generan emisiones y a preparar tu inventario ambiental.
          </p>
        </div>
        <CurvasAmbientales />
      </header>

      {borradores.length > 0 ? (
        <section className="asi-continuar" aria-label="Caracterizaciones guardadas">
          <h3>Continúa donde lo dejaste</h3>
          <ul>
            {borradores.slice(0, 3).map((borrador) => {
              const info = infoEntidad(borrador.tipo)
              const Icono = ICONOS[borrador.tipo]
              const avance = progreso(borrador)
              return (
                <li key={borrador.id}>
                  <span className="asi-continuar-icono" aria-hidden="true">
                    <Icono size={18} strokeWidth={2} />
                  </span>
                  <div className="asi-continuar-texto">
                    <strong>{info.titulo}</strong>
                    <span>
                      {PASOS_ETIQUETA[borrador.paso]} · {avance.atendidas} de {avance.total} fuentes atendidas ·{' '}
                      {fechaCorta(borrador.actualizada)}
                    </span>
                    {borrador.descripcion ? <em>«{borrador.descripcion.slice(0, 90)}{borrador.descripcion.length > 90 ? '…' : ''}»</em> : null}
                  </div>
                  <button type="button" className="asi-boton asi-boton--suave" onClick={() => onContinuar(borrador.id)}>
                    <Play size={14} aria-hidden="true" />
                    Continuar
                  </button>
                  <button
                    type="button"
                    className="asi-icono-boton"
                    onClick={() => onEliminar(borrador.id)}
                    aria-label={`Eliminar caracterización de ${info.titulo}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="asi-que-calcular">
        <h3 id="asi-que-calcular" className="asi-pregunta-inicial">
          ¿Qué quieres calcular?
        </h3>
        <div className="asi-entidades" role="radiogroup" aria-labelledby="asi-que-calcular">
          {ENTIDADES.map((entidad, indice) => {
            const Icono = ICONOS[entidad.id]
            const activa = elegido === entidad.id
            return (
              <button
                key={entidad.id}
                type="button"
                role="radio"
                aria-checked={activa}
                className={`asi-entidad asi-entidad--${entidad.id} ${activa ? 'asi-entidad--elegida' : ''}`}
                style={{ animationDelay: `${indice * 70}ms` }}
                onClick={() => elegir(entidad.id)}
                disabled={Boolean(elegido) && !activa}
              >
                <span className="asi-entidad-icono" aria-hidden="true">
                  <Icono size={22} strokeWidth={1.9} />
                </span>
                <span className="asi-entidad-texto">
                  <strong>{entidad.titulo}</strong>
                  <span>{entidad.descripcion}</span>
                </span>
                <IlustracionEntidad tipo={entidad.id} />
                <span className="asi-entidad-marca" aria-hidden="true">
                  {activa ? <Check size={16} strokeWidth={3} /> : <ArrowRight size={16} strokeWidth={2.4} />}
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
