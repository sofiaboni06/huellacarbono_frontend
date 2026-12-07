import { useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, MessageSquareText, Pencil, Sparkles, Undo2 } from 'lucide-react'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { infoEntidad } from '../motor/conocimiento'
import { motorAsistente } from '../motor'
import type { EstadoAsistente } from '../useAsistente'
import AyudaContextual from './AyudaContextual'
import { EtiquetaOrigen, IconoDeFuente, PildoraAlcance } from './comunes'

interface ConversacionProps {
  estado: EstadoAsistente
}

/**
 * Conversación guiada: una pregunta a la vez, con opciones grandes. Se puede
 * escribir con palabras propias en cualquier momento; el panel lateral muestra
 * lo que el asistente ha entendido hasta ahora.
 */
export default function Conversacion({ estado }: ConversacionProps) {
  const { actual, derivados } = estado
  const avisar = useAviso()
  const [modo, setModo] = useState<'descripcion' | 'guiado'>(
    actual && (actual.descripcion || actual.pila.length > 0) ? 'guiado' : 'descripcion',
  )
  const [texto, setTexto] = useState('')
  const [ayudaAbierta, setAyudaAbierta] = useState(false)

  if (!actual || !derivados) return null
  const info = infoEntidad(actual.tipo)
  const { pregunta, fuentes, avance } = derivados
  const activas = fuentes.filter((fuente) => fuente.estado !== 'descartada')
  const haySobreQueTrabajar = actual.pila.length > 0 || actual.detectadas.length > 0
  const porcentaje = avance.total ? Math.round((avance.atendidas / avance.total) * 100) : 0

  function describir(evento: FormEvent) {
    evento.preventDefault()
    const limpio = texto.trim()
    if (limpio.length < 8 || !actual) return
    const reconocidas = motorAsistente.interpretar(limpio, actual.tipo).length
    estado.describir(limpio)
    setTexto('')
    setModo('guiado')
    avisar(
      reconocidas
        ? `Identifiqué ${reconocidas} posible${reconocidas === 1 ? '' : 's'} fuente${reconocidas === 1 ? '' : 's'} de emisión. Vamos a confirmarlas.`
        : 'No reconocí fuentes en ese texto. Nombra equipos, vehículos o servicios concretos, o sigue con las preguntas guiadas.',
      reconocidas ? 'exito' : 'info',
    )
  }

  return (
    <div className="asi-conversacion">
      <div className="asi-conv-principal">
        <div className="asi-conv-barra">
          <div className="asi-progreso" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje} aria-label="Avance de la caracterización">
            <span style={{ width: `${Math.max(porcentaje, 4)}%` }} />
          </div>
          <p>
            {modo === 'descripcion'
              ? `Cuéntanos sobre ${info.sujeto}`
              : `${avance.atendidas} de ${avance.total} fuentes atendidas`}
          </p>
          <button type="button" className="asi-boton asi-boton--texto" onClick={() => setAyudaAbierta(true)}>
            <HelpCircle size={16} aria-hidden="true" />
            Ayuda
          </button>
        </div>

        {modo === 'descripcion' ? (
          <section className="asi-describir" aria-labelledby="asi-describir-titulo">
            <span className="asi-etiqueta-ia">
              <Sparkles size={14} aria-hidden="true" />
              Asistente
            </span>
            <h3 id="asi-describir-titulo">Descríbenos con tus palabras qué hace {info.sujeto}</h3>
            <p className="asi-ayuda-texto">
              Cuanto más cuentes sobre equipos, vehículos, compras y energía, menos preguntas te haremos. Puedes
              escribir poco y completar después.
            </p>
            <form onSubmit={describir}>
              <textarea
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                placeholder={info.placeholder}
                rows={5}
                maxLength={1500}
                aria-label="Descripción libre de la actividad"
              />
              <div className="asi-acciones">
                <button type="submit" className="asi-boton" disabled={texto.trim().length < 8}>
                  <Sparkles size={16} aria-hidden="true" />
                  Interpretar mi descripción
                </button>
                <button type="button" className="asi-boton asi-boton--suave" onClick={() => setModo('guiado')}>
                  Prefiero responder preguntas
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>
        ) : pregunta ? (
          <section className="asi-pregunta" key={pregunta.clave} aria-labelledby="asi-pregunta-titulo">
            {pregunta.intro ? (
              <p className="asi-intro">
                <Sparkles size={15} aria-hidden="true" />
                <span>{pregunta.intro}</span>
              </p>
            ) : null}
            <h3 id="asi-pregunta-titulo">{pregunta.texto}</h3>
            <div className="asi-opciones" role="radiogroup" aria-labelledby="asi-pregunta-titulo">
              {pregunta.opciones.map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  role="radio"
                  aria-checked={false}
                  className={`asi-opcion ${opcion.id === 'no_se' ? 'asi-opcion--duda' : ''}`}
                  onClick={() => estado.responder(pregunta, opcion.id)}
                >
                  <span className="asi-opcion-radio" aria-hidden="true" />
                  <span className="asi-opcion-texto">
                    <strong>{opcion.etiqueta}</strong>
                    {opcion.detalle ? <span>{opcion.detalle}</span> : null}
                  </span>
                </button>
              ))}
            </div>
            <details className="asi-porque">
              <summary>¿Por qué lo preguntamos?</summary>
              <p>{pregunta.porQue}</p>
            </details>
            <div className="asi-conv-pie">
              <button type="button" className="asi-boton asi-boton--texto" onClick={estado.atras} disabled={actual.pila.length === 0}>
                <Undo2 size={15} aria-hidden="true" />
                Volver a la anterior
              </button>
              <button
                type="button"
                className="asi-boton asi-boton--suave"
                onClick={() => estado.irA('diagnostico', 'Terminó la caracterización y abrió el diagnóstico.')}
                disabled={!haySobreQueTrabajar}
              >
                Terminar y ver diagnóstico
              </button>
            </div>
          </section>
        ) : (
          <section className="asi-listo">
            <span className="asi-listo-icono" aria-hidden="true">
              <CheckCircle2 size={30} strokeWidth={1.8} />
            </span>
            <h3>Ya tenemos lo necesario para tu diagnóstico</h3>
            <p className="asi-ayuda-texto">
              Revisamos {avance.total} posibles fuentes de emisión. Ahora puedes confirmar, descartar o ajustar lo que
              el asistente propuso.
            </p>
            <div className="asi-acciones">
              <button type="button" className="asi-boton" onClick={() => estado.irA('diagnostico', 'Terminó la caracterización y abrió el diagnóstico.')}>
                Ver mi diagnóstico
                <ArrowRight size={16} aria-hidden="true" />
              </button>
              <button type="button" className="asi-boton asi-boton--texto" onClick={estado.atras} disabled={actual.pila.length === 0}>
                <ArrowLeft size={15} aria-hidden="true" />
                Cambiar la última respuesta
              </button>
            </div>
          </section>
        )}

        {modo === 'guiado' ? (
          <details className="asi-mas-detalle">
            <summary>
              <MessageSquareText size={16} aria-hidden="true" />
              Añadir detalles con mis palabras
            </summary>
            <form onSubmit={describir}>
              <textarea
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                placeholder="Ej. También tenemos una planta eléctrica diésel para los cortes de luz."
                rows={3}
                maxLength={1500}
                aria-label="Añadir más detalles"
              />
              <button type="submit" className="asi-boton asi-boton--suave" disabled={texto.trim().length < 8}>
                <Sparkles size={15} aria-hidden="true" />
                Interpretar
              </button>
            </form>
          </details>
        ) : null}
      </div>

      <aside className="asi-entiendo" aria-label="Lo que entiende el asistente">
        <h3>Lo que entiendo hasta ahora</h3>
        {actual.descripcion ? <blockquote>«{actual.descripcion}»</blockquote> : null}
        {activas.length === 0 ? (
          <p className="asi-ayuda-texto">
            Aquí irán apareciendo las fuentes de emisión a medida que respondas, cada una con su alcance candidato.
          </p>
        ) : (
          <ul>
            {activas.map((fuente) => (
              <li key={fuente.id}>
                <span className="asi-fuente-icono" aria-hidden="true">
                  <IconoDeFuente icono={fuente.icono} size={16} />
                </span>
                <div>
                  <strong>{fuente.nombre}</strong>
                  <div className="asi-fila-meta">
                    <PildoraAlcance alcance={fuente.alcance} />
                    <EtiquetaOrigen origen={fuente.origen} />
                  </div>
                </div>
                {actual.respuestas[fuente.id] ? (
                  <button
                    type="button"
                    className="asi-icono-boton"
                    onClick={() => estado.cambiarRespuesta(fuente.id)}
                    aria-label={`Cambiar mi respuesta sobre ${fuente.nombre}`}
                    title="Cambiar respuesta"
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <p className="asi-nota-motor">
          El asistente propone; las reglas verifican el alcance y el motor oficial calculará. Nunca se inventan factores
          ni cantidades.
        </p>
      </aside>

      {ayudaAbierta ? (
        <AyudaContextual
          contexto={{ tipo: actual.tipo, fuenteId: pregunta?.fuenteId }}
          onCerrar={() => setAyudaAbierta(false)}
        />
      ) : null}
    </div>
  )
}
