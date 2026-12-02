import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { NAV, type SeccionId } from '../landingDatos'
import BotonLanding from './BotonLanding'
import logoHuella from "../../../assets/images/logo-huella.png"
import { Link } from 'react-router-dom'
import logoFabrica from "../../../assets/images/logo-fabrica-software.png"

interface Props {
  activa: SeccionId
  fija: boolean
}

export default function LandingNav({ activa, fija }: Props) {
  const [abierto, setAbierto] = useState(false)
  const cerrar = () => setAbierto(false)

  return (
    <header className="ld-nav ld-nav--fija" data-fija={fija ? 'si' : 'no'}>
      <div className="ld-nav__interno">
        
        {/* Contenedor de los Logos */}
        <a
          href="#"
          className="ld-nav__logo"
          onClick={cerrar}
          aria-label="GEOVA · Fábrica de Software CTPI"
        >
          <span className="ld-nav__marca">
            <img src={logoHuella} alt="" />
            <span className="ld-nav__nombre">GEOVA</span>
          </span>
          <span className="ld-nav__separador" aria-hidden="true" />
          <span className="ld-nav__fabrica-bloque" aria-hidden="true">
            <img className="ld-nav__fabrica" src={logoFabrica} alt="" />
            <span className="ld-nav__fabrica-origen">CTPI</span>
          </span>
        </a>

        <nav className={abierto ? 'ld-nav__links es-abierto' : 'ld-nav__links'} id="ld-menu" aria-label="Secciones">
          {NAV.map((item) =>
            item.ruta ? (
              <Link
                key={item.id}
                to={item.ruta}
                className={activa === item.id ? 'es-activo' : ''}
              >
                {item.etiqueta}
              </Link>
            ) : (
              <a
                key={item.id}
                href={`/#${item.id}`}
                className={activa === item.id ? 'es-activo' : ''}
              >
                {item.etiqueta}
              </a>
            ),
          )}
          
          <span className="ld-nav__cta-movil">
            <BotonLanding to="/login" onClick={cerrar}>
              Comenzar Ahora
            </BotonLanding>
          </span>
        </nav>

        <span className="ld-nav__cta">
          <BotonLanding to="/login">Comenzar Ahora</BotonLanding>
        </span>

        <button
          type="button"
          className="ld-nav__burger"
          aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={abierto}
          aria-controls="ld-menu"
          onClick={() => setAbierto((v) => !v)}
        >
          {abierto ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  )
}
