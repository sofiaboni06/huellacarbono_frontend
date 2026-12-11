import { useCallback, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  Cloud,
  Contact,
  Droplets,
  HelpCircle,
  History,
  Home,
  Landmark,
  Library,
  Ruler,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  UserRound,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { usePerfil } from '../../../context/PerfilContext'
import { HIJOS_CARBONO, hijoCarbonoActivo } from '../../Calculos/familiaCarbono'
import type { HijoCarbono } from '../../Calculos/familiaCarbono'
import { HIJOS_HIDRICA, hijoHidricaActivo } from '../../Calculos/familiaHidrica'
import type { HijoHidrica } from '../../Calculos/familiaHidrica'
import { esAdminGeneral } from '../../../services/acceso'
import { useClickOutside } from '../../../hooks/useClickOutside'
import EcoMarca from '../../../components/common/EcoMarca'
import { AccionesHuellas } from './BarraSuperior'
import './SidebarInicio.css'

interface EnlaceLateral {
  to: string
  etiqueta: string
  Icono: LucideIcon
  permiso?: string
}

const ICONO_HIJO: Record<HijoCarbono['id'], LucideIcon> = {
  procedimiento: ClipboardList,
  asistente: Sparkles,
  datos: ClipboardList,
  reportes: BarChart3,
  historial: History,
}

const ICONO_HIJO_HIDRICA: Record<HijoHidrica['id'], LucideIcon> = {
  procedimiento: ClipboardList,
  reportes: BarChart3,
  historico: History,
  metas: Target,
}

/** Datos normalizados que carga el administrador general. */
const CATALOGOS: EnlaceLateral[] = [
  { to: '/gestion/catalogos?seccion=cadena', etiqueta: 'Alcances 1, 2 y 3', Icono: Cloud, permiso: 'alcance_emision.ver' },
  { to: '/gestion/catalogos?seccion=metodologias', etiqueta: 'Metodologías', Icono: BookOpen, permiso: 'metodologia.ver' },
  { to: '/gestion/catalogos?seccion=factores', etiqueta: 'Factores de emisión', Icono: Library, permiso: 'factor_emision.ver' },
  { to: '/gestion/unidades-medida', etiqueta: 'Unidades de medida', Icono: Ruler, permiso: 'unidad_medida.ver' },
  { to: '/gestion/catalogos?seccion=tipos-agua', etiqueta: 'Tipos de agua', Icono: Droplets, permiso: 'tipo_agua.ver' },
  { to: '/gestion/catalogos?seccion=componentes', etiqueta: 'Componentes hídricos', Icono: Droplets, permiso: 'componente_hidrico.ver' },
  { to: '/gestion/catalogos?seccion=parametros', etiqueta: 'Parámetros hídricos', Icono: Droplets, permiso: 'parametro_hidrico.ver' },
  { to: '/gestion/catalogos?seccion=criterios-calidad', etiqueta: 'Criterios de agua gris', Icono: Droplets, permiso: 'parametro_hidrico.ver' },
  { to: '/gestion/catalogos?seccion=productos-hidricos', etiqueta: 'Productos hídricos', Icono: Droplets, permiso: 'producto_hidrico.ver' },
]

/** Secciones del desplegable «Gestión» (rutas existentes). */
const GESTION: EnlaceLateral[] = [
  { to: '/gestion/centros', etiqueta: 'Centros', Icono: Landmark, permiso: 'centro.ver' },
  { to: '/gestion/usuarios', etiqueta: 'Usuarios', Icono: UserRound, permiso: 'usuario.ver' },
  { to: '/gestion/perfiles', etiqueta: 'Perfiles', Icono: Contact, permiso: 'rol.ver' },
  { to: '/gestion/roles-permisos', etiqueta: 'Roles y permisos', Icono: ShieldCheck, permiso: 'rol.ver' },
  { to: '/gestion/organizaciones', etiqueta: 'Empresas', Icono: Building2, permiso: 'organizacion.ver' },
]

function destinoActivo(pathname: string, search: string, to: string) {
  const [ruta, consulta = ''] = to.split('?')
  if (pathname !== ruta) return false
  if (!consulta) return true
  const esperada = new URLSearchParams(consulta)
  const actual = new URLSearchParams(search)
  for (const [clave, valor] of esperada.entries()) {
    if (actual.get(clave) !== valor) return false
  }
  return true
}

interface SidebarInicioProps {
  movil: boolean
  onCerrar: () => void
}

/** Una sola navegación, permanente en escritorio y desplegable en móvil. */
export default function SidebarInicio({ movil, onCerrar }: SidebarInicioProps) {
  const { puede, rol } = usePerfil()
  const adminGeneral = esAdminGeneral(rol)
  const verCalculo =
    !adminGeneral &&
    (puede('calculo_carbono.ver') ||
      puede('calculo_carbono.crear') ||
      puede('calculo_hidrico.ver') ||
      puede('calculo_hidrico.crear'))
  const verMisReportes = !adminGeneral && (puede('calculo_carbono.ver') || puede('calculo_hidrico.ver'))
  const hijosCarbono = HIJOS_CARBONO.filter((hijo) => {
    if (!hijo.permiso) return true
    const codigos = Array.isArray(hijo.permiso) ? hijo.permiso : [hijo.permiso]
    return codigos.some((codigo) => puede(codigo))
  })
  const hijosHidrica = HIJOS_HIDRICA.filter((hijo) => hijo.permiso.some((codigo) => puede(codigo)))
  const huella = CATALOGOS.filter((enlace) => (enlace.permiso ? puede(enlace.permiso) : false))
  const gestion = GESTION.filter((enlace) => (enlace.permiso ? puede(enlace.permiso) : false))
  const { pathname, search } = useLocation()

  const hijoActivo = hijoCarbonoActivo(pathname, search)
  const enCarbono = hijoActivo !== null
  const hijoHidrico = hijoHidricaActivo(pathname, search)
  const enHidrica = hijoHidrico !== null
  const enCalculadora = pathname.startsWith('/calculos') || enCarbono
  const enHuella =
    pathname.startsWith('/gestion/catalogos') || pathname.startsWith('/gestion/unidades-medida')
  const enGestion = pathname.startsWith('/gestion') && !enHuella

  const [calculoAbierto, setCalculoAbierto] = useState(enCalculadora)
  const [carbonoAbierto, setCarbonoAbierto] = useState(enCarbono)
  const [hidricaAbierta, setHidricaAbierta] = useState(enHidrica)
  const [huellaAbierta, setHuellaAbierta] = useState(enHuella)
  const [gestionAbierta, setGestionAbierta] = useState(enGestion)

  const cerrarCalculo = useCallback(() => {
    if (!enCalculadora) setCalculoAbierto(false)
  }, [enCalculadora])
  const cerrarHuella = useCallback(() => {
    if (!enHuella) setHuellaAbierta(false)
  }, [enHuella])
  const cerrarGestion = useCallback(() => {
    if (!enGestion) setGestionAbierta(false)
  }, [enGestion])
  const refCalculo = useClickOutside<HTMLLIElement>(cerrarCalculo, calculoAbierto)
  const refHuella = useClickOutside<HTMLLIElement>(cerrarHuella, huellaAbierta)
  const refGestion = useClickOutside<HTMLLIElement>(cerrarGestion, gestionAbierta)

  const rutaActual = `${pathname}${search}`
  const [rutaPrevia, setRutaPrevia] = useState(rutaActual)
  if (rutaPrevia !== rutaActual) {
    setRutaPrevia(rutaActual)
    setCalculoAbierto(enCalculadora)
    setCarbonoAbierto(enCarbono)
    setHidricaAbierta(enHidrica)
    setHuellaAbierta(enHuella)
    setGestionAbierta(enGestion)
  }

  return (
    <aside id="panel-navegacion" className="ini-lateral geo-cajon"
      role={movil ? 'dialog' : undefined} aria-modal={movil || undefined} aria-label="Menú lateral">
      <div className="ini-lateral-top">
        <NavLink
          to="/inicio"
          className="ini-lateral-marca"
          onClick={onCerrar}
          aria-label="SIGECA, ir al inicio"
        >
          <EcoMarca className="ini-lateral-marca-icono" />
          <span className="ini-lateral-marca-texto">
            <b>SIGECA</b>
            <small>Gestión ambiental</small>
          </span>
        </NavLink>

        {movil && <button
          type="button"
          className="ini-lateral-cerrar geo-hamburguesa"
          onClick={onCerrar}
          aria-label="Cerrar menú lateral"
        >
          <span aria-hidden="true"><i /><i /><i /></span>
        </button>}
      </div>

      <div className="geo-cajon-cuerpo">
      <AccionesHuellas onCerrar={onCerrar} />
      <nav className="ini-lateral-nav" aria-label="Módulos">
        <ul className="ini-lateral-lista">
          <li className="ini-lateral-seccion">Espacio de trabajo</li>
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

          {verMisReportes ? (
            <li>
              <NavLink
                to="/mis-reportes"
                className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`}
                onClick={onCerrar}
              >
                <ChartNoAxesCombined size={17} strokeWidth={2.1} aria-hidden="true" />
                <span>Mis reportes</span>
              </NavLink>
            </li>
          ) : null}

          {verCalculo ? (
          <li className="ini-lateral-grupo" ref={refCalculo}>
            <button
              type="button"
              className={`ini-lateral-enlace ini-lateral-gestion ${enCalculadora ? 'activo' : ''}`}
              onClick={() => {
                setGestionAbierta(false)
                setHuellaAbierta(false)
                setCalculoAbierto((v) => !v)
              }}
              aria-expanded={calculoAbierto}
              aria-controls={calculoAbierto ? 'panel-calculadoras' : undefined}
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
              <div className="ini-lateral-submenu" id="panel-calculadoras" role="group" aria-label="Calculadora">
                {hijosCarbono.length > 0 ? (<div className="ini-lateral-padre">
                  <button
                    type="button"
                    className={`ini-lateral-subenlace ${enCarbono ? 'activo' : ''}`}
                    aria-expanded={carbonoAbierto}
                    aria-controls={carbonoAbierto ? 'panel-carbono' : undefined}
                    onClick={() => {
                      setHidricaAbierta(false)
                      setCarbonoAbierto((abiertoAhora) => !abiertoAhora)
                    }}
                  >
                    <Cloud size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>Huella de carbono</span>
                    <ChevronDown
                      size={13}
                      strokeWidth={2.4}
                      aria-hidden="true"
                      className={`ini-lateral-flecha ${carbonoAbierto ? 'girada' : ''}`}
                    />
                  </button>
                  {carbonoAbierto ? (
                    <div className="ini-lateral-nietos" id="panel-carbono" role="group" aria-label="Procedimientos de carbono">
                      {hijosCarbono.map((hijo) => {
                        const Icono = ICONO_HIJO[hijo.id]
                        return (
                          <Link
                            key={hijo.id}
                            to={hijo.to}
                            className={`ini-lateral-nieto ${hijoActivo === hijo.id ? 'activo' : ''}`}
                            aria-current={hijoActivo === hijo.id ? 'page' : undefined}
                            onClick={onCerrar}
                          >
                            <Icono size={14} strokeWidth={2.1} aria-hidden="true" />
                            <span>{hijo.etiqueta}</span>
                          </Link>
                        )
                      })}
                    </div>
                  ) : null}
                </div>) : null}
                {hijosHidrica.length > 0 ? (
                  <div className="ini-lateral-padre geo-familia-agua">
                    <button
                      type="button"
                      className={`ini-lateral-subenlace ${enHidrica ? 'activo' : ''}`}
                      aria-expanded={hidricaAbierta}
                      aria-controls={hidricaAbierta ? 'panel-hidrica' : undefined}
                      onClick={() => {
                        setCarbonoAbierto(false)
                        setHidricaAbierta((abiertoAhora) => !abiertoAhora)
                      }}
                    >
                      <Droplets size={15} strokeWidth={2.1} aria-hidden="true" />
                      <span>Huella hídrica</span>
                      <ChevronDown
                        size={13}
                        strokeWidth={2.4}
                        aria-hidden="true"
                        className={`ini-lateral-flecha ${hidricaAbierta ? 'girada' : ''}`}
                      />
                    </button>
                    {hidricaAbierta ? (
                      <div className="ini-lateral-nietos" id="panel-hidrica" role="group" aria-label="Procedimientos de huella hídrica">
                        {hijosHidrica.map((hijo) => {
                          const Icono = ICONO_HIJO_HIDRICA[hijo.id]
                          return (
                            <Link
                              key={hijo.id}
                              to={hijo.to}
                              className={`ini-lateral-nieto ${hijoHidrico === hijo.id ? 'activo' : ''}`}
                              aria-current={hijoHidrico === hijo.id ? 'page' : undefined}
                              onClick={onCerrar}
                            >
                              <Icono size={14} strokeWidth={2.1} aria-hidden="true" />
                              <span>{hijo.etiqueta}</span>
                            </Link>
                          )
                        })}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </li>
          ) : null}

          {huella.length > 0 ? (
          <li className="ini-lateral-grupo" ref={refHuella}>
            <button
              type="button"
              className={`ini-lateral-enlace ini-lateral-gestion ${enHuella ? 'activo' : ''}`}
              onClick={() => {
                setCalculoAbierto(false)
                setGestionAbierta(false)
                setHuellaAbierta((v) => !v)
              }}
              aria-expanded={huellaAbierta}
            >
              <Library size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Catálogos</span>
              <ChevronDown
                size={14}
                strokeWidth={2.4}
                aria-hidden="true"
                className={`ini-lateral-flecha ${huellaAbierta ? 'girada' : ''}`}
              />
            </button>

            {huellaAbierta ? (
              <div className="ini-lateral-submenu" role="group" aria-label="Catálogos">
                {huella.map(({ to, etiqueta, Icono }) => (
                  <Link
                    key={to}
                    to={to}
                    className={`ini-lateral-subenlace ${destinoActivo(pathname, search, to) ? 'activo' : ''}`}
                    aria-current={destinoActivo(pathname, search, to) ? 'page' : undefined}
                    onClick={onCerrar}
                  >
                    <Icono size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>{etiqueta}</span>
                  </Link>
                ))}
              </div>
            ) : null}
          </li>
          ) : null}

          {!adminGeneral && puede('dato_actividad.ver') && !verCalculo ? (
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

          {!adminGeneral && !verCalculo ? (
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

          {gestion.length > 0 ? (
          <li className="ini-lateral-grupo" ref={refGestion}>
            <button
              type="button"
              className={`ini-lateral-enlace ini-lateral-gestion ${enGestion ? 'activo' : ''}`}
              onClick={() => {
                setCalculoAbierto(false)
                setHuellaAbierta(false)
                setGestionAbierta((v) => !v)
              }}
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
              <div className="ini-lateral-submenu" role="group" aria-label="Gestión">
                {gestion.map(({ to, etiqueta, Icono }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) => `ini-lateral-subenlace ${isActive ? 'activo' : ''}`}
                    onClick={onCerrar}
                  >
                    <Icono size={15} strokeWidth={2.1} aria-hidden="true" />
                    <span>{etiqueta}</span>
                  </NavLink>
                ))}
              </div>
            ) : null}
          </li>
          ) : null}
          <li className="ini-lateral-seccion">Preferencias y soporte</li>
          <li>
            <NavLink to="/configuracion" className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`} onClick={onCerrar}>
              <Settings size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Configuración</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/ayuda" className={({ isActive }) => `ini-lateral-enlace ${isActive ? 'activo' : ''}`} onClick={onCerrar}>
              <HelpCircle size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Ayuda</span>
            </NavLink>
          </li>
        </ul>
      </nav>
      </div>
    </aside>
  )
}
