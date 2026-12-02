import { useCallback, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  ChevronDown,
  ClipboardList,
  Cloud,
  Contact,
  Droplets,
  HelpCircle,
  History,
  Home,
  Landmark,
  Leaf,
  Library,
  Ruler,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { usePerfil } from '../../../context/PerfilContext'
import { HIJOS_CARBONO, hijoCarbonoActivo } from '../../Calculos/familiaCarbono'
import type { HijoCarbono } from '../../Calculos/familiaCarbono'
import { PERMISOS_CATALOGO } from '../../../services/acceso'
import { useClickOutside } from '../../../hooks/useClickOutside'
import './SidebarInicio.css'

interface EnlaceLateral {
  to: string
  etiqueta: string
  Icono: LucideIcon
  permiso?: string
}

const ICONO_HIJO: Record<HijoCarbono['id'], LucideIcon> = {
  procedimiento: ClipboardList,
  datos: ClipboardList,
  reportes: BarChart3,
  historial: History,
  guias: BookOpen,
}

/** Secciones del desplegable «Gestión» (rutas existentes). */
const GESTION: EnlaceLateral[] = [
  { to: '/gestion/centros', etiqueta: 'Centros', Icono: Landmark, permiso: 'centro.ver' },
  { to: '/gestion/usuarios', etiqueta: 'Usuarios', Icono: UserRound, permiso: 'usuario.ver' },
  { to: '/gestion/perfiles', etiqueta: 'Perfiles', Icono: Contact, permiso: 'rol.ver' },
  { to: '/gestion/roles-permisos', etiqueta: 'Roles y permisos', Icono: ShieldCheck, permiso: 'rol.ver' },
  { to: '/gestion/organizaciones', etiqueta: 'Organizaciones', Icono: Building2, permiso: 'organizacion.ver' },
  { to: '/gestion/catalogos', etiqueta: 'Catálogos', Icono: Library },
  { to: '/gestion/unidades-medida', etiqueta: 'Unidades de medida', Icono: Ruler, permiso: 'unidad_medida.ver' },
]

interface SidebarInicioProps {
  /** Estado del cajón en pantallas pequeñas. */
  abierto: boolean
  /** Cierra el cajón móvil (al navegar o tocar el fondo). */
  onCerrar: () => void
}

/**
 * Barra lateral fija del Dashboard y de las vistas principales: marca, módulos,
 * desplegables de Cálculo y Gestión y tarjeta ambiental.
 */
export default function SidebarInicio({ abierto, onCerrar }: SidebarInicioProps) {
  const { puede } = usePerfil()
  const verCalculo = puede('calculo_carbono.ver') || puede('calculo_carbono.crear')
  const verCatalogos = PERMISOS_CATALOGO.some((codigo) => puede(codigo))
  const hijosCarbono = HIJOS_CARBONO.filter((hijo) => {
    if (!hijo.permiso) return true
    const codigos = Array.isArray(hijo.permiso) ? hijo.permiso : [hijo.permiso]
    return codigos.some((codigo) => puede(codigo))
  })
  const gestion = GESTION.filter((enlace) => {
    if (enlace.to === '/gestion/catalogos') return verCatalogos
    if (enlace.permiso) return puede(enlace.permiso)
    return false
  })
  const { pathname, search } = useLocation()

  const hijoActivo = hijoCarbonoActivo(pathname, search)
  const enCarbono = hijoActivo !== null
  const enCalculadora = pathname.startsWith('/calculos') || enCarbono
  const enGestion = pathname.startsWith('/gestion')

  const [calculoAbierto, setCalculoAbierto] = useState(enCalculadora)
  const [carbonoAbierto, setCarbonoAbierto] = useState(enCarbono)
  const [gestionAbierta, setGestionAbierta] = useState(enGestion)

  const cerrarCalculo = useCallback(() => {
    if (!enCalculadora) setCalculoAbierto(false)
  }, [enCalculadora])
  const cerrarGestion = useCallback(() => {
    if (!enGestion) setGestionAbierta(false)
  }, [enGestion])
  const refCalculo = useClickOutside<HTMLLIElement>(cerrarCalculo, calculoAbierto)
  const refGestion = useClickOutside<HTMLLIElement>(cerrarGestion, gestionAbierta)

  const rutaActual = `${pathname}${search}`
  const [rutaPrevia, setRutaPrevia] = useState(rutaActual)
  if (rutaPrevia !== rutaActual) {
    setRutaPrevia(rutaActual)
    setCalculoAbierto(enCalculadora)
    setCarbonoAbierto(enCarbono)
    setGestionAbierta(pathname.startsWith('/gestion'))
  }

  const enHidrica = pathname.startsWith('/calculos') && new URLSearchParams(search).get('tipo') === 'hidrica'

  return (
    <aside className={`ini-lateral ${abierto ? 'abierto' : ''}`} aria-label="Menú lateral">
      <div className="ini-lateral-top">
        <NavLink to="/inicio" className="ini-lateral-marca" onClick={onCerrar}>
          <span className="ini-lateral-hoja" aria-hidden="true">
            <Leaf size={16} strokeWidth={2.4} />
          </span>
          <span className="ini-lateral-marca-texto">
            <b>Huella</b>
            <i>Verde</i>
          </span>
        </NavLink>

        <button
          type="button"
          className="ini-lateral-cerrar"
          onClick={onCerrar}
          aria-label="Cerrar menú lateral"
        >
          <X size={20} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <nav className="ini-lateral-nav" aria-label="Módulos">
        <ul className="ini-lateral-lista">
          <li>
            <NavLink
              to="/inicio"
              end
              className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`}
              onClick={onCerrar}
            >
              <Home size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Inicio</span>
            </NavLink>
          </li>

          {verCalculo ? (
          <li className="ini-lateral-grupo" ref={refCalculo}>
            <button
              type="button"
              className={`ini-lateral-enlace ini-lateral-gestion ${enCalculadora ? 'activo' : ''}`}
              onClick={() => {
                setGestionAbierta(false)
                setCalculoAbierto((v) => !v)
              }}
              aria-haspopup="menu"
              aria-expanded={calculoAbierto}
            >
              <Calculator size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Calculadora</span>
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
                className={`ini-lateral-flecha ${calculoAbierto ? 'girada' : ''}`}
              />
            </button>

            {calculoAbierto ? (
              <div className="ini-lateral-submenu" role="menu" aria-label="Calculadora">
                <div className="ini-lateral-padre">
                  <button
                    type="button"
                    className={`ini-lateral-subenlace ${enCarbono ? 'activo' : ''}`}
                    aria-expanded={carbonoAbierto}
                    onClick={() => setCarbonoAbierto((abiertoAhora) => !abiertoAhora)}
                  >
                    <Cloud size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>Carbono</span>
                    <ChevronDown
                      size={13}
                      strokeWidth={2.4}
                      aria-hidden="true"
                      className={`ini-lateral-flecha ${carbonoAbierto ? 'girada' : ''}`}
                    />
                  </button>
                  {carbonoAbierto ? (
                    <div className="ini-lateral-nietos" role="group" aria-label="Procedimientos de carbono">
                      {hijosCarbono.map((hijo) => {
                        const Icono = ICONO_HIJO[hijo.id]
                        return (
                          <Link
                            key={hijo.id}
                            to={hijo.to}
                            role="menuitem"
                            className={`ini-lateral-nieto ${hijoActivo === hijo.id ? 'activo' : ''}`}
                            aria-current={hijoActivo === hijo.id ? 'page' : undefined}
                            onClick={() => {
                              setCalculoAbierto(false)
                              onCerrar()
                            }}
                          >
                            <Icono size={14} strokeWidth={2.1} aria-hidden="true" />
                            <span>{hijo.etiqueta}</span>
                          </Link>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
                <Link
                  to="/calculos?tipo=hidrica"
                  role="menuitem"
                  className={`ini-lateral-subenlace ${enHidrica ? 'activo' : ''}`}
                  aria-current={enHidrica ? 'page' : undefined}
                  onClick={() => {
                    setCalculoAbierto(false)
                    onCerrar()
                  }}
                >
                  <Droplets size={15} strokeWidth={2.1} aria-hidden="true" />
                  <span>Huella hídrica</span>
                </Link>
              </div>
            ) : null}
          </li>
          ) : null}

          {puede('dato_actividad.ver') && !verCalculo ? (
            <li>
              <NavLink
                to="/datos-actividad"
                className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`}
                onClick={onCerrar}
              >
                <ClipboardList size={17} strokeWidth={2.1} aria-hidden="true" />
                <span>Datos de actividad</span>
              </NavLink>
            </li>
          ) : null}

          {!verCalculo ? (
          <li>
            <NavLink
              to="/guias"
              className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`}
              onClick={onCerrar}
            >
              <BookOpen size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Guías</span>
            </NavLink>
          </li>
          ) : null}

          <li className="ini-lateral-corte" aria-hidden="true" />

          <li>
            <NavLink
              to="/configuracion"
              className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`}
              onClick={onCerrar}
            >
              <Settings size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Configuración</span>
            </NavLink>
          </li>

          <li>
            <NavLink
              to="/ayuda"
              className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`}
              onClick={onCerrar}
            >
              <HelpCircle size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Ayuda</span>
            </NavLink>
          </li>

          {gestion.length > 0 ? (
          <li className="ini-lateral-grupo" ref={refGestion}>
            <button
              type="button"
              className={`ini-lateral-enlace ini-lateral-gestion ${enGestion ? 'activo' : ''}`}
              onClick={() => {
                setCalculoAbierto(false)
                setGestionAbierta((v) => !v)
              }}
              aria-haspopup="menu"
              aria-expanded={gestionAbierta}
            >
              <Users size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Gestión</span>
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
                className={`ini-lateral-flecha ${gestionAbierta ? 'girada' : ''}`}
              />
            </button>

            {gestionAbierta ? (
              <div className="ini-lateral-submenu" role="menu" aria-label="Gestión">
                {gestion.map(({ to, etiqueta, Icono }) => (
                  <NavLink
                    key={to}
                    to={to}
                    role="menuitem"
                    className={({ isActive }) => `ini-lateral-subenlace ${isActive ? 'activo' : ''}`}
                    onClick={() => {
                      setGestionAbierta(false)
                      onCerrar()
                    }}
                  >
                    <Icono size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>{etiqueta}</span>
                  </NavLink>
                ))}
              </div>
            ) : null}
          </li>
          ) : null}
        </ul>
      </nav>

      <div className="ini-lateral-planta">
        {verCalculo ? (
          <Link to="/calculos?tipo=carbono" className="ini-lateral-lema" onClick={onCerrar}>
            <span className="ini-lateral-lema-hoja" aria-hidden="true">
              <Leaf size={15} strokeWidth={2.2} />
            </span>
            <strong>Pequeñas acciones, grandes cambios.</strong>
            <span>Cuidemos el planeta →</span>
          </Link>
        ) : (
          <div className="ini-lateral-lema">
            <span className="ini-lateral-lema-hoja" aria-hidden="true">
              <Leaf size={15} strokeWidth={2.2} />
            </span>
            <strong>Pequeñas acciones, grandes cambios.</strong>
            <span>Cuidemos el planeta</span>
          </div>
        )}
      </div>
    </aside>
  )
}
