import { Link } from 'react-router-dom'
import { ExternalLink, LifeBuoy, Mail } from 'lucide-react'
import logoGeova from '../../../assets/images/logo-huella.png'
import logoFabrica from '../../../assets/images/logo-fabrica-software.png'
import senaLogo from '../../../assets/images/sena-logo.png'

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

export default function LandingFooter() {
  return (
    <footer className="ld-pie">
      <div className="ld-contenedor ld-pie__contenedor">
        <div className="ld-pie__superior">
          {/* -------------------------- Identidad GEOVA ------------------------- */}
          <div className="ld-pie__identidad">
            <span className="ld-pie__placa-logo">
              <img src={logoGeova} alt="Logotipo oficial de GEOVA" />
            </span>
            <h2 className="ld-pie__nombre">GEOVA</h2>
            <p className="ld-pie__descripcion">
              Plataforma para la gestión y evaluación de la huella de carbono y la huella hídrica.
            </p>
            <div className="ld-pie__sellos" aria-label="Instituciones aliadas">
              <span className="ld-pie__sello-sena">
                <img src={senaLogo} alt="Servicio Nacional de Aprendizaje SENA" />
              </span>
              <img className="ld-pie__sello-fabrica" src={logoFabrica} alt="Fábrica de Software" />
            </div>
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

        {/* ---------------------- Franja institucional inferior ----------------- */}
        <div className="ld-pie__inferior">
          <p className="ld-pie__institucion-inferior">
            Servicio Nacional de Aprendizaje SENA | Centro de Teleinformática y Producción Industrial CTPI - Regional Cauca
          </p>
          <p className="ld-pie__copyright">Copyright©2026</p>
        </div>
      </div>
    </footer>
  )
}
