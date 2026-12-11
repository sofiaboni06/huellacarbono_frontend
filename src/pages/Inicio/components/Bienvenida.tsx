import { Building2, MapPin, Sprout } from 'lucide-react'
import SelectorOrganizacion from './SelectorOrganizacion'
import { usePerfil } from '../../../context/PerfilContext'
import { esAdminGeneral } from '../../../services/acceso'
import './Bienvenida.css'

interface Opcion {
  id: string
  nombre: string
}

interface Props {
  organizaciones: Opcion[]
  periodos: Opcion[]
  organizacionId: string
  periodoId: string
  onOrganizacion: (id: string) => void
  onPeriodo: (id: string) => void
}

export default function Bienvenida(props: Props) {
  const { perfil, puede, permisosListos, rol, centroNombre, regionalNombre } = usePerfil()
  const nombre = perfil.nombre.trim() || 'de nuevo'
  const veCalculo =
    permisosListos && (puede('calculo_carbono.ver') || puede('calculo_carbono.crear'))
  const muestraCentro =
    permisosListos && !esAdminGeneral(rol) && Boolean(centroNombre.trim())

  return (
    <section className="ini-bienvenida" aria-label="Bienvenida">
      <div className="ini-bienvenida-texto">
        <p className="ini-bienvenida-badge">Bienvenido a SIGECA</p>
        <h1 className="ini-bienvenida-saludo">
          Hola, <span className="ini-bienvenida-nombre">{nombre}</span>
          <span className="ini-bienvenida-mano" aria-hidden="true">
            <Sprout size={26} strokeWidth={1.8} />
          </span>
        </h1>
        <p className="ini-bienvenida-subtitulo">
          {veCalculo
            ? 'Aquí tienes un resumen de tu impacto ambiental y el camino para reducirlo.'
            : 'Explora tu espacio en SIGECA y lo que tu perfil habilita hoy.'}
        </p>

        {muestraCentro ? (
          <div className="ini-bienvenida-sede" aria-label="Centro de formación">
            <span className="ini-bienvenida-sede-item">
              <Building2 size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>
                <small>Centro</small>
                <strong>{centroNombre}</strong>
              </span>
            </span>
            {regionalNombre.trim() ? (
              <span className="ini-bienvenida-sede-item">
                <MapPin size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  <small>Regional</small>
                  <strong>{regionalNombre}</strong>
                </span>
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      {veCalculo ? <SelectorOrganizacion {...props} /> : null}
    </section>
  )
}
