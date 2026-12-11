import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Droplets, Leaf, Pause, Play } from 'lucide-react'
import escenaAgua from '../../../assets/images/ld-escena-agua.jpg'
import escenaCarbono from '../../../assets/images/ld-escena-carbono.jpg'
import BotonLanding from './BotonLanding'

interface Escena {
  id: 'agua' | 'carbono'
  imagen: string
  etiqueta: string
  detalle: string
  Icono: LucideIcon
}

const ESCENAS: Escena[] = [
  { id: 'agua', imagen: escenaAgua, etiqueta: 'Huella hídrica', detalle: 'Agua azul, verde y gris', Icono: Droplets },
  { id: 'carbono', imagen: escenaCarbono, etiqueta: 'Huella de carbono', detalle: 'Alcances 1, 2 y 3', Icono: Leaf },
]
const DURACION_MS = 6500

export default function HeroLanding() {
  const [actual, setActual] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(
    () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (!reproduciendo) return
    const temporizador = window.setTimeout(() => setActual((i) => (i + 1) % ESCENAS.length), DURACION_MS)
    return () => window.clearTimeout(temporizador)
  }, [actual, reproduciendo])

  return (
    <section className="ld-hero" id="inicio" aria-labelledby="ld-hero-titulo">
      <div className="ld-contenedor ld-hero__interno">
        <div className="ld-hero__copy" data-revelar>
          <h1 id="ld-hero-titulo">
            Calcula, reduce y
            <span className="ld-hero__acento">cuida el planeta</span>
          </h1>
          <p className="ld-hero__texto">
            Con <strong>SIGECA</strong> descubre tu impacto ambiental, conoce tu huella de carbono e
            hídrica, y toma acción para un futuro más sostenible.
          </p>
          <div className="ld-hero__acciones">
            <BotonLanding to="/login">Calcular mi huella</BotonLanding>
            <BotonLanding
              href="#metodologia"
              variante="secundario"
              icono={<Play size={12} fill="currentColor" strokeWidth={0} />}
            >
              Ver cómo funciona
            </BotonLanding>
          </div>
        </div>

        <div className="ld-hero__escenario" data-escena={ESCENAS[actual].id}>
          <div className="ld-hero__foto" aria-hidden="true">
            {ESCENAS.map(({ id, imagen }, i) => (
              <img
                key={id}
                className={i === actual ? 'es-actual' : undefined}
                src={imagen}
                alt=""
                fetchPriority={i === 0 ? 'high' : 'low'}
                decoding="async"
              />
            ))}
          </div>

          <div className="ld-hero__escenas" role="group" aria-label="Huellas que calcula SIGECA">
            {ESCENAS.map(({ id, etiqueta, detalle, Icono }, i) => (
              <button
                key={id}
                type="button"
                className={`ld-hero__escena ld-hero__escena--${id}`}
                aria-pressed={i === actual}
                onClick={() => setActual(i)}
                style={{ '--ld-duracion': `${DURACION_MS}ms` } as CSSProperties}
                data-reproduciendo={reproduciendo && i === actual ? 'si' : undefined}
              >
                <span className="ld-hero__escena-icono" aria-hidden="true">
                  <Icono size={18} strokeWidth={2.2} />
                </span>
                <span>
                  <strong>{etiqueta}</strong>
                  <small>{detalle}</small>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="ld-hero__pausa"
            onClick={() => setReproduciendo((v) => !v)}
            aria-label={reproduciendo ? 'Pausar cambio de imágenes' : 'Reanudar cambio de imágenes'}
          >
            {reproduciendo ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  )
}
