import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { HelpCircle, Lightbulb, Send, X } from 'lucide-react'
import { PREGUNTAS_FRECUENTES } from '../motor/ayuda'
import type { ContextoAyuda, RespuestaAyuda } from '../motor/ayuda'
import { buscarFuente } from '../motor/conocimiento'
import { motorAsistente } from '../motor'

interface AyudaContextualProps {
  contexto: ContextoAyuda
  onCerrar: () => void
}

interface Entrada {
  pregunta: string
  respuesta: RespuestaAyuda | null
}

/**
 * Panel de ayuda: explica los términos técnicos con ejemplos de la actividad que
 * la persona está describiendo. No responde fuera de su glosario.
 */
export default function AyudaContextual({ contexto, onCerrar }: AyudaContextualProps) {
  const [texto, setTexto] = useState('')
  const [historial, setHistorial] = useState<Entrada[]>([])
  const campo = useRef<HTMLInputElement>(null)
  const fuente = contexto.fuenteId ? buscarFuente(contexto.fuenteId) : undefined

  useEffect(() => {
    campo.current?.focus()
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [onCerrar])

  function preguntar(pregunta: string) {
    const limpia = pregunta.trim()
    if (!limpia) return
    setHistorial((previo) => [{ pregunta: limpia, respuesta: motorAsistente.ayuda(limpia, contexto) }, ...previo])
    setTexto('')
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    preguntar(texto)
  }

  return (
    <div className="asi-ayuda-fondo" onClick={onCerrar}>
      <aside
        className="asi-ayuda"
        role="dialog"
        aria-modal="true"
        aria-label="Ayuda del asistente"
        onClick={(evento) => evento.stopPropagation()}
      >
        <header className="asi-ayuda-cab">
          <span className="asi-ayuda-icono" aria-hidden="true">
            <HelpCircle size={20} />
          </span>
          <div>
            <h3>¿En qué te ayudamos?</h3>
            <p>{fuente ? `Contexto: ${fuente.nombre}` : 'Preguntas sobre huella de carbono'}</p>
          </div>
          <button type="button" className="asi-icono-boton" onClick={onCerrar} aria-label="Cerrar la ayuda">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="asi-ayuda-cuerpo">
          <div className="asi-chips" role="list" aria-label="Preguntas frecuentes">
            {PREGUNTAS_FRECUENTES.map((item) => (
              <button key={item.id} type="button" role="listitem" className="asi-chip" onClick={() => preguntar(item.texto)}>
                {item.texto}
              </button>
            ))}
          </div>

          <div className="asi-ayuda-respuestas" aria-live="polite">
            {historial.length === 0 ? (
              <p className="asi-ayuda-vacio">
                Elige una pregunta o escribe la tuya. Las respuestas usan ejemplos de lo que estás describiendo.
              </p>
            ) : null}
            {historial.map((entrada, indice) => (
              <article key={`${entrada.pregunta}-${indice}`} className="asi-ayuda-tarjeta">
                <p className="asi-ayuda-usuario">{entrada.pregunta}</p>
                {entrada.respuesta ? (
                  <>
                    <h4>{entrada.respuesta.titulo}</h4>
                    <p>{entrada.respuesta.texto}</p>
                    {entrada.respuesta.ejemplo ? (
                      <p className="asi-ayuda-ejemplo">
                        <Lightbulb size={15} aria-hidden="true" />
                        <span>{entrada.respuesta.ejemplo}</span>
                      </p>
                    ) : null}
                  </>
                ) : (
                  <p>
                    Todavía no tengo una respuesta confiable para eso. Prueba con una de las preguntas de arriba o
                    consulta la sección de ayuda de la plataforma.
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>

        <form className="asi-ayuda-form" onSubmit={enviar}>
          <input
            ref={campo}
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder="Escribe tu pregunta…"
            aria-label="Escribe tu pregunta"
            maxLength={200}
          />
          <button type="submit" className="asi-boton" disabled={texto.trim().length < 3}>
            <Send size={15} aria-hidden="true" />
            Preguntar
          </button>
        </form>
      </aside>
    </div>
  )
}
