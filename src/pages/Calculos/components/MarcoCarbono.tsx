import { Link, useLocation } from 'react-router-dom'
import { usePerfil } from '../../../context/PerfilContext'
import { HIJOS_CARBONO, hijoCarbonoActivo } from '../familiaCarbono'
import './MarcoCarbono.css'

function permitido(
  permiso: string | readonly string[] | undefined,
  puede: (codigo: string) => boolean,
) {
  if (!permiso) return true
  const codigos = Array.isArray(permiso) ? permiso : [permiso]
  return codigos.some((codigo) => puede(codigo))
}

/** Migas y pestañas de la familia Carbono, compartidas por sus hijos. */
export default function MarcoCarbono() {
  const { pathname, search } = useLocation()
  const { puede } = usePerfil()
  const veCalculo = puede('calculo_carbono.ver') || puede('calculo_carbono.crear')
  const activo = hijoCarbonoActivo(pathname, search)
  const hijos = HIJOS_CARBONO.filter((hijo) => permitido(hijo.permiso, puede))

  if (!activo || !veCalculo) return null

  return (
    <nav className="cal-familia" aria-label="Calculadora, carbono y procedimientos">
      <p className="cal-familia-ruta">
        <span>Calculadora</span>
        <span aria-hidden="true">/</span>
        <b>Carbono</b>
      </p>
      <div className="cal-familia-hijos" role="list">
        {hijos.map((hijo) => (
          <Link
            key={hijo.id}
            to={hijo.to}
            role="listitem"
            className={`cal-familia-hijo ${activo === hijo.id ? 'activo' : ''}`}
            aria-current={activo === hijo.id ? 'page' : undefined}
          >
            {hijo.etiqueta}
          </Link>
        ))}
      </div>
    </nav>
  )
}
