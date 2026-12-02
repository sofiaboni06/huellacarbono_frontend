import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Cloud,
  Lightbulb,
  MapPin,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { usePerfil } from '../../../context/PerfilContext'
import { destinoGestion, esAdminGeneral } from '../../../services/acceso'
import escenaPortada from '../../../assets/images/ld-paso-laptop.jpg'
import logoGeova from '../../../assets/images/logo-huella.png'
import './PanelAcceso.css'

interface Acceso {
  to: string
  titulo: string
  detalle: string
  tono: 'azul' | 'verde' | 'cian' | 'noche'
  Icono: LucideIcon
}

function mensajePrincipal(params: {
  esGeneral: boolean
  administraCentro: boolean
}): { titulo: string; detalle: string } {
  if (params.esGeneral) {
    return {
      titulo: 'Desde aquí cuidas toda la plataforma.',
      detalle:
        'Asigna administradores por centro, acompaña la operación y deja que cada equipo arme su cálculo de huella.',
    }
  }
  if (params.administraCentro) {
    return {
      titulo: 'Tu centro ya tiene espacio en GEOVA.',
      detalle:
        'Define perfiles, marca permisos y asigna al equipo. La calculadora aparece sola cuando el perfil tiene permiso de cálculo.',
    }
  }
  return {
    titulo: 'Explora lo que tu perfil habilita hoy.',
    detalle:
      'Consulta guías, configuración y lo que tu centro te abre. Si necesitas la calculadora, quien administra tu centro puede habilitarla.',
  }
}

export default function PanelAcceso() {
  const { perfil, puede, permisos, permisosListos, rol, centroNombre, regionalNombre } = usePerfil()
  const nombre = [perfil.nombre, perfil.apellidos].filter(Boolean).join(' ').trim() || perfil.nombre.trim() || 'equipo'
  const esGeneral = permisosListos && puede('centro.ver')
  const administraCentro = permisosListos && puede('usuario.ver')
  const muestraCentro = permisosListos && !esAdminGeneral(rol) && Boolean(centroNombre.trim())
  const gestionTo = destinoGestion(permisos)
  const mensaje = mensajePrincipal({ esGeneral, administraCentro })

  const accesos: Acceso[] = []

  if (puede('usuario.ver') || puede('centro.ver') || puede('rol.ver') || puede('organizacion.ver')) {
    accesos.push({
      to: gestionTo,
      titulo: esGeneral ? 'Centros' : 'Gestión',
      detalle: esGeneral
        ? 'Administra centros y responsables de cada sede.'
        : 'Usuarios, perfiles y permisos de tu centro.',
      tono: 'azul',
      Icono: Users,
    })
  }

  if (puede('factor_emision.ver') || puede('unidad_medida.ver')) {
    accesos.push({
      to: '/gestion/catalogos',
      titulo: 'Catálogos',
      detalle: 'Factores, unidades y parámetros ambientales.',
      tono: 'cian',
      Icono: Cloud,
    })
  }

  if (puede('calculo_carbono.ver')) {
    accesos.push({
      to: '/reportes',
      titulo: 'Reportes',
      detalle: 'Visualiza informes e indicadores disponibles.',
      tono: 'verde',
      Icono: BarChart3,
    })
  }

  accesos.push({
    to: '/guias',
    titulo: 'Guías',
    detalle: 'Recorre el proceso de cálculo y el material de apoyo.',
    tono: 'verde',
    Icono: BookOpen,
  })

  accesos.push({
    to: '/configuracion',
    titulo: 'Preferencias',
    detalle: 'Ajusta cómo se ve y se siente tu espacio.',
    tono: 'noche',
    Icono: Settings,
  })

  const primaria = accesos[0]
  const secundaria = accesos.find((item) => item.to === '/guias') ?? accesos[1]
  const IconoPrimaria = primaria?.Icono
  const IconoSecundaria = secundaria?.Icono

  return (
    <div className="ini-portada">
      <section className="ini-portada-hero" aria-labelledby="ini-portada-saludo">
        <div className="ini-portada-copy">
          <p className="ini-portada-badge">
            <CheckCircle2 size={14} strokeWidth={2.4} aria-hidden="true" />
            Bienvenido a GEOVA
          </p>

          <h1 id="ini-portada-saludo" className="ini-portada-saludo">
            Hola, <span>{nombre}</span>
          </h1>

          <p className="ini-portada-lead">{mensaje.titulo}</p>
          <p className="ini-portada-texto">{mensaje.detalle}</p>

          {muestraCentro ? (
            <div className="ini-portada-sede" aria-label="Ubicación institucional">
              <span>
                <Building2 size={15} strokeWidth={2.2} aria-hidden="true" />
                <small>Centro de formación</small>
                <strong>{centroNombre}</strong>
              </span>
              {regionalNombre.trim() ? (
                <span>
                  <MapPin size={15} strokeWidth={2.2} aria-hidden="true" />
                  <small>Regional</small>
                  <strong>{regionalNombre}</strong>
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="ini-portada-acciones">
            {primaria && IconoPrimaria ? (
              <Link className="ini-portada-boton ini-portada-boton--primario" to={primaria.to}>
                <IconoPrimaria size={17} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {primaria.titulo === 'Gestión' || primaria.titulo === 'Centros'
                    ? esGeneral
                      ? 'Administrar centros'
                      : 'Ir a gestión'
                    : primaria.titulo}
                </span>
                <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
              </Link>
            ) : null}
            {secundaria && IconoSecundaria ? (
              <Link className="ini-portada-boton ini-portada-boton--suave" to={secundaria.to}>
                <IconoSecundaria size={17} strokeWidth={2.2} aria-hidden="true" />
                <span>{secundaria.titulo === 'Guías' ? 'Consultar guías' : secundaria.titulo}</span>
                <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>

        <aside className="ini-portada-visual" aria-hidden="true">
          <p className="ini-portada-lema">
            Pequeñas acciones,
            <strong> grandes cambios</strong>
          </p>
          <div className="ini-portada-foto">
            <img src={escenaPortada} alt="" />
          </div>
        </aside>
      </section>

      <section className="ini-portada-accesos" aria-label="Accesos rápidos">
        <ul>
          {accesos.slice(0, 4).map((acceso) => {
            const { Icono } = acceso
            return (
              <li key={`${acceso.to}-${acceso.titulo}`}>
                <Link to={acceso.to} className={`ini-portada-card tono-${acceso.tono}`}>
                  <span className="ini-portada-card-icono" aria-hidden="true">
                    <Icono size={20} strokeWidth={2.1} />
                  </span>
                  <span className="ini-portada-card-texto">
                    <strong>{acceso.titulo}</strong>
                    <small>{acceso.detalle}</small>
                  </span>
                  <span className="ini-portada-card-flecha" aria-hidden="true">
                    <ArrowRight size={16} strokeWidth={2.3} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <footer className="ini-portada-pie">
        <p>
          <Lightbulb size={16} strokeWidth={2.2} aria-hidden="true" />
          Juntos construimos una gestión ambiental <strong>más clara y accionable.</strong>
        </p>
        <div className="ini-portada-marca">
          <img src={logoGeova} alt="" aria-hidden="true" />
          <span>
            <b>GEOVA</b>
            <small>Gestión y Evaluación de la Huella de Carbono y Agua</small>
          </span>
        </div>
      </footer>
    </div>
  )
}
