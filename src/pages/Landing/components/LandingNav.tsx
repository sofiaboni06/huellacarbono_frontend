import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { NAV, type SeccionId } from '../landingDatos'
import BotonLanding from './BotonLanding'
import logoHuella from '../../../assets/images/logo-huella.png'
import { Link } from 'react-router-dom'
import SellosInstitucionales from '../../../components/common/SellosInstitucionales'
import RamaCircuito from '../../../components/common/RamaCircuito'

interface Props {
  activa: SeccionId
  fija: boolean
}

export default function LandingNav({ activa, fija }: Props) {
  const [abierto, setAbierto] = useState(false)
  const cerrar = () => setAbierto(false)

  return (
    <header className="ld-nav" data-fija={fija ? 'si' : 'no'}>
      <div className="ld-nav__interno">
        <div className="ld-nav__identidad">
          <a href="/#inicio" className="ld-nav__marca" onClick={cerrar} aria-label="SIGECA, ir al inicio"
            aria-current={activa === 'inicio' ? 'location' : undefined}>
            <img src={logoHuella} alt="" />
            <span className="ld-nav__nombre">SIGECA</span>
          </a>
          <RamaCircuito />
          <SellosInstitucionales />
        </div>

        <nav className={abierto ? 'ld-nav__links es-abierto' : 'ld-nav__links'} id="ld-menu" aria-label="Secciones">
          {NAV.map((item) =>
            item.ruta ? (
              <Link
                key={item.id}
                to={item.ruta}
                aria-current={activa === item.id ? 'page' : undefined}
                className={activa === item.id ? 'es-activo' : ''}
                onClick={cerrar}
              >
                {item.etiqueta}
              </Link>
            ) : (
              <a
                key={item.id}
                href={`/#${item.id}`}
                data-inicio={item.id === 'inicio' || undefined}
                aria-current={activa === item.id ? 'location' : undefined}
                className={activa === item.id ? 'es-activo' : ''}
                onClick={cerrar}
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
