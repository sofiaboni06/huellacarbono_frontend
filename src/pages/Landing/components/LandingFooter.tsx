import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp, ExternalLink, LifeBuoy, Mail, MapPin, Navigation, Rss } from 'lucide-react'
import logoGeova from '../../../assets/images/logo-huella.png'
import logoFabrica from '../../../assets/images/logo-fabrica-oscuro.png'
import senaLogo from '../../../assets/images/sena-verde.png'

interface Enlace {
  etiqueta: string
  to: string
}

/** Rutas reales declaradas en src/App.tsx (no se inventan destinos). */
const ENLACES_RAPIDOS: Enlace[] = [
  { etiqueta: 'Inicio', to: '/' },
  { etiqueta: 'Huella de Carbono', to: '/calculos?tipo=carbono' },
  { etiqueta: 'Huella Hídrica', to: '/calculos?tipo=hidrica' },
  { etiqueta: 'Reportes', to: '/reportes' },
  { etiqueta: 'Guías', to: '/guias' },
]

const CORREO_INSTITUCIONAL = 'fabricasoftwarectpi@misena.edu.co'

/** Dirección publicada por el CTPI en ctpisenacauca.blogspot.com y en el directorio de sedes del SENA. */
const DIRECCION_CTPI = 'Carrera 9 # 71N-60, Barrio El Placer – Alto Cauca, Popayán'
const CONSULTA_MAPA = encodeURIComponent(
  'SENA Centro de Teleinformática y Producción Industrial, Carrera 9 71N-60, Popayán, Cauca',
)

const iconoMarca = (d: string) => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
    <path d={d} />
  </svg>
)

/** Íconos de marca dibujados a mano: lucide-react no incluye logotipos de redes sociales. */
const FACEBOOK = iconoMarca(
  'M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1Z',
)
const INSTAGRAM = (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
  </svg>
)
const EQUIS = iconoMarca(
  'M17.8 3h3l-6.6 7.6L22 21h-6.1l-4.8-6.2L5.6 21h-3l7.1-8.1L2.2 3h6.2l4.3 5.7L17.8 3Zm-1 16.2h1.7L7.3 4.7H5.5l11.3 14.5Z',
)

interface Red {
  etiqueta: string
  detalle: string
  href: string
  icono: ReactNode
}

const REDES: Red[] = [
  { etiqueta: 'Facebook', detalle: 'CTPI SENA Cauca', href: 'https://www.facebook.com/CTPISENACauca', icono: FACEBOOK },
  { etiqueta: 'Facebook', detalle: 'SENA Cauca', href: 'https://www.facebook.com/SENACaucaOficial', icono: FACEBOOK },
  { etiqueta: 'Instagram', detalle: '@senacomunica', href: 'https://www.instagram.com/senacomunica/', icono: INSTAGRAM },
  { etiqueta: 'X', detalle: '@SENAComunica', href: 'https://x.com/SENAComunica', icono: EQUIS },
  {
    etiqueta: 'Blog',
    detalle: 'Noticias CTPI',
    href: 'https://ctpisenacauca.blogspot.com/',
    icono: <Rss size={17} strokeWidth={2.2} aria-hidden="true" />,
  },
]

export default function LandingFooter() {
  return (
    <footer className="ld-pie">
      <div className="ld-contenedor ld-pie__contenedor">
        <div className="ld-pie__superior">
          {/* -------------------------- Identidad SIGECA ------------------------- */}
          <div className="ld-pie__identidad">
            <div className="ld-pie__marca">
              <img src={logoGeova} alt="Logotipo oficial de SIGECA" />
              <h2 className="ld-pie__nombre">SIGECA</h2>
            </div>
            <p className="ld-pie__descripcion">
              Plataforma para la gestión y evaluación de la huella de carbono y la huella hídrica.
            </p>
            <div className="ld-pie__sellos" aria-label="Instituciones aliadas">
              <img className="ld-pie__sello-sena" src={senaLogo} alt="Servicio Nacional de Aprendizaje SENA" />
              <img className="ld-pie__sello-fabrica" src={logoFabrica} alt="Fábrica de Software" />
            </div>

            <p className="ld-pie__siguenos">Síguenos · SENA CTPI</p>
            <ul className="ld-pie__redes">
              {REDES.map(({ etiqueta, detalle, href, icono }) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${etiqueta} ${detalle}`}
                    title={`${etiqueta} · ${detalle}`}
                  >
                    {icono}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* --------------------------- Navegación ----------------------------- */}
          <nav className="ld-pie__columna" aria-label="Enlaces rápidos del pie">
            <h2>Enlaces rápidos</h2>
            {ENLACES_RAPIDOS.map(({ etiqueta, to }) => (
              <Link key={`${etiqueta}-${to}`} to={to}>
                {etiqueta}
              </Link>
            ))}
          </nav>

          {/* --------------------- Información institucional -------------------- */}
          <nav className="ld-pie__columna" aria-label="Información institucional">
            <h2>Institucional</h2>
            <a href="https://www.sena.edu.co/" target="_blank" rel="noopener noreferrer">
              Servicio Nacional de Aprendizaje SENA
              <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
            </a>
            <a
              href="https://ctpisenacauca.blogspot.com/p/nosotros.html"
              target="_blank"
              rel="noopener noreferrer"
            >
              Centro de Teleinformática y Producción Industrial (CTPI) – Regional Cauca
              <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
            </a>
            <span className="ld-pie__fija">Fábrica de Software CTPI</span>
            <a href="/#ld-proposito-titulo">Misión</a>
            <a href="/#ld-proposito-titulo">Visión</a>
          </nav>

          {/* --------------------------- Contacto -------------------------------- */}
          <div className="ld-pie__columna">
            <h2>Contáctanos</h2>
            <span className="ld-pie__etiqueta-contacto">Correo institucional:</span>
            <a href={`mailto:${CORREO_INSTITUCIONAL}`}>
              <Mail size={15} strokeWidth={2.1} aria-hidden="true" />
              {CORREO_INSTITUCIONAL}
            </a>
            <span className="ld-pie__etiqueta-contacto">Soporte técnico:</span>
            <a href="https://soporte.cloudsenactpi.net/" target="_blank" rel="noopener noreferrer">
              <LifeBuoy size={15} strokeWidth={2.1} aria-hidden="true" />
              soporte.cloudsenactpi.net
            </a>
          </div>
        </div>

        {/* ------------------------------ Ubicación ----------------------------- */}
        <div className="ld-pie__ubicacion">
          <div className="ld-pie__donde">
            <span className="ld-pie__donde-icono" aria-hidden="true">
              <MapPin size={22} strokeWidth={2.1} />
            </span>
            <div>
              <h2>¿Dónde estamos?</h2>
              <p>
                <strong>SENA · Centro de Teleinformática y Producción Industrial</strong>
                {DIRECCION_CTPI}
              </p>
            </div>
            <a
              className="ld-pie__llegar"
              href={`https://www.google.com/maps/dir/?api=1&destination=${CONSULTA_MAPA}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Navigation size={15} strokeWidth={2.2} aria-hidden="true" />
              Cómo llegar
            </a>
          </div>
          <figure className="ld-pie__mapa">
            <iframe
              title="Mapa de ubicación del SENA CTPI en Popayán"
              src={`https://www.google.com/maps?q=${CONSULTA_MAPA}&z=16&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </figure>
        </div>
      </div>

      {/* ---------------------- Franja institucional inferior ----------------- */}
      <div className="ld-pie__inferior">
        <div className="ld-contenedor ld-pie__inferior-interno">
          <p className="ld-pie__institucion-inferior">
            <strong>Servicio Nacional de Aprendizaje SENA</strong>
            <span>Centro de Teleinformática y Producción Industrial CTPI · Regional Cauca</span>
          </p>
          <p className="ld-pie__copyright">© {new Date().getFullYear()} SIGECA · Todos los derechos reservados</p>
          <button
            type="button"
            className="ld-pie__subir"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp size={15} strokeWidth={2.4} aria-hidden="true" />
            Volver arriba
          </button>
        </div>
      </div>
    </footer>
  )
}
