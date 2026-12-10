import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Menu as MenuIcon, Search, X } from 'lucide-react'
import { useNotificaciones } from '../../../context/NotificacionesContext'
import { usePerfil } from '../../../context/PerfilContext'
import { esAdminGeneral, esRutaDeOperacion } from '../../../services/acceso'
import { useClickOutside } from '../../../hooks/useClickOutside'
import MenuNotificaciones from './MenuNotificaciones'
import MenuPerfil from './MenuPerfil'
import fotoPerfil from '../../../assets/images/profile.png'
import logoFabrica from '../../../assets/images/logo-fabrica.png'
import './BarraSuperior.css'

interface SeccionBuscable {
  titulo: string
  to: string
  /** Palabras clave para la búsqueda (se normalizan sin acentos). */
  claves: string
  codigo?: string | readonly string[]
}

/** Secciones reales de la plataforma que el buscador puede abrir. */
const SECCIONES: SeccionBuscable[] = [
  { titulo: 'Inicio', to: '/inicio', claves: 'inicio dashboard panel resumen' },
  {
    titulo: 'Cálculos',
    to: '/calculos',
    claves: 'calculos huella hidrica carbono asistente',
    codigo: ['calculo_carbono.ver', 'calculo_carbono.crear'],
  },
  {
    titulo: 'Datos de actividad',
    to: '/datos-actividad',
    claves: 'datos actividad registro medicion cantidad documento fuente alcance',
    codigo: 'dato_actividad.ver',
  },
  { titulo: 'Reportes', to: '/reportes', claves: 'reportes informes pdf descargas analitica', codigo: 'calculo_carbono.ver' },
  { titulo: 'Configuración', to: '/configuracion', claves: 'configuracion preferencias tema idioma' },
  { titulo: 'Ayuda', to: '/ayuda', claves: 'ayuda faq preguntas guias contacto' },
  { titulo: 'Mi perfil', to: '/perfil', claves: 'perfil usuario datos personales' },
  { titulo: 'Notificaciones', to: '/perfil/notificaciones', claves: 'notificaciones historial avisos' },
  { titulo: 'Seguridad', to: '/perfil/seguridad', claves: 'seguridad contrasena password clave' },
  { titulo: 'Preferencias', to: '/perfil/preferencias', claves: 'preferencias notificaciones ajustes' },
  { titulo: 'Gestión de usuarios', to: '/gestion/usuarios', claves: 'gestion usuarios administrar', codigo: 'usuario.ver' },
  { titulo: 'Gestión de perfiles', to: '/gestion/perfiles', claves: 'gestion perfiles administrar', codigo: 'rol.ver' },
  { titulo: 'Roles y permisos', to: '/gestion/roles-permisos', claves: 'roles permisos gestion seguridad', codigo: 'rol.ver' },
  { titulo: 'Organizaciones', to: '/gestion/organizaciones', claves: 'organizaciones sedes departamentos municipios empresas', codigo: 'organizacion.ver' },
  { titulo: 'Alcances 1, 2 y 3', to: '/gestion/catalogos?seccion=cadena', claves: 'alcances actividades fuentes factores emision calculadora huella carbono', codigo: 'alcance_emision.ver' },
  { titulo: 'Metodologías', to: '/gestion/catalogos?seccion=metodologias', claves: 'metodologias catalogo huella carbono', codigo: 'metodologia.ver' },
  { titulo: 'Factores de emisión', to: '/gestion/catalogos?seccion=factores', claves: 'factores emision catalogo huella carbono', codigo: 'factor_emision.ver' },
  { titulo: 'Unidades de medida', to: '/gestion/unidades-medida', claves: 'unidades medida catalogo huella carbono', codigo: 'unidad_medida.ver' },
  { titulo: 'Tipos de agua', to: '/gestion/catalogos?seccion=tipos-agua', claves: 'tipos agua catalogo huella', codigo: 'tipo_agua.ver' },
  { titulo: 'Componentes hídricos', to: '/gestion/catalogos?seccion=componentes', claves: 'componentes hidricos catalogo agua', codigo: 'componente_hidrico.ver' },
  { titulo: 'Parámetros hídricos', to: '/gestion/catalogos?seccion=parametros', claves: 'parametros hidricos catalogo agua', codigo: 'parametro_hidrico.ver' },
  { titulo: 'Productos hídricos', to: '/gestion/catalogos?seccion=productos-hidricos', claves: 'productos hidricos factores agua arroz cafe catalogo', codigo: 'producto_hidrico.ver' },
]

/** Quita acentos y pasa a minúsculas para comparar búsquedas. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

interface BarraSuperiorProps {
  /** Abre o cierra el cajón lateral en pantallas pequeñas. */
  onAlternarLateral: () => void
  placeholder?: string
}

/**
 * Barra superior del Dashboard: buscador de secciones, notificaciones
 * con contador de pendientes y acceso al menú de perfil.
 */
export default function BarraSuperior({
  onAlternarLateral,
  placeholder = 'Buscar en la plataforma...',
}: BarraSuperiorProps) {
  const navigate = useNavigate()
  const { noLeidas } = useNotificaciones()
  const { perfil, puede, rol } = usePerfil()
  const adminGeneral = esAdminGeneral(rol)

  const buscadorRef = useRef<HTMLInputElement>(null)
  const [consulta, setConsulta] = useState('')
  const [foco, setFoco] = useState(false)
  const [notifAbierta, setNotifAbierta] = useState(false)
  const [perfilAbierto, setPerfilAbierto] = useState(false)

  const cerrarNotif = useCallback(() => setNotifAbierta(false), [])
  const cerrarPerfil = useCallback(() => setPerfilAbierto(false), [])
  const refNotif = useClickOutside<HTMLDivElement>(cerrarNotif, notifAbierta)
  const refPerfil = useClickOutside<HTMLDivElement>(cerrarPerfil, perfilAbierto)

  const refBuscador = useClickOutside<HTMLDivElement>(() => setFoco(false), foco)

  const resultados = useMemo(() => {
    const texto = normalizar(consulta.trim())
    if (!texto) return []
    return SECCIONES.filter((seccion) => {
      if (adminGeneral && esRutaDeOperacion(seccion.to)) return false
      if (seccion.codigo) {
        const codigos = typeof seccion.codigo === 'string' ? [seccion.codigo] : seccion.codigo
        if (!codigos.some((codigo) => puede(codigo))) return false
      }
      return normalizar(seccion.titulo).includes(texto) || normalizar(seccion.claves).includes(texto)
    }).slice(0, 6)
  }, [adminGeneral, consulta, puede])

  const ir = (to: string) => {
    setConsulta('')
    setFoco(false)
    setNotifAbierta(false)
    setPerfilAbierto(false)
    navigate(to)
  }

  const alternarNotif = () => {
    setPerfilAbierto(false)
    setNotifAbierta((v) => !v)
  }

  const alternarPerfil = () => {
    setNotifAbierta(false)
    setPerfilAbierto((v) => !v)
  }

  const manejarTeclas = (evento: ReactKeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'Enter' && resultados.length > 0) {
      evento.preventDefault()
      ir(resultados[0].to)
    } else if (evento.key === 'Escape') {
      setConsulta('')
      setFoco(false)
    }
  }

  useEffect(() => {
    const alTeclado = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault()
        buscadorRef.current?.focus()
      }
    }
    window.addEventListener('keydown', alTeclado)
    return () => window.removeEventListener('keydown', alTeclado)
  }, [])

  const nombreCompleto = `${perfil.nombre} ${perfil.apellidos}`.trim()
  const panelVisible = foco && consulta.trim().length > 0

  return (
    <header className="ini-barra">
      <button
        type="button"
        className="ini-barra-burger"
        onClick={onAlternarLateral}
        aria-label="Abrir menú lateral"
      >
        <MenuIcon size={21} strokeWidth={2.2} aria-hidden="true" />
      </button>

      <img className="hv-marca-fabrica" src={logoFabrica} alt="Fábrica de Software" />

      <div className="ini-busca" ref={refBuscador}>
        <Search className="ini-busca-icono" size={16} strokeWidth={2.2} aria-hidden="true" />
        <input
          ref={buscadorRef}
          className="ini-busca-input"
          type="search"
          value={consulta}
          onChange={(evento) => setConsulta(evento.target.value)}
          onFocus={() => setFoco(true)}
          onKeyDown={manejarTeclas}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-expanded={panelVisible}
          role="combobox"
          aria-controls="ini-busca-resultados"
          autoComplete="off"
        />
        <kbd className="ini-busca-atajo">Ctrl + K</kbd>
        {consulta ? (
          <button
            type="button"
            className="ini-busca-limpiar"
            onClick={() => setConsulta('')}
            aria-label="Limpiar búsqueda"
          >
            <X size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : null}

        {panelVisible ? (
          <div className="ini-busca-panel" id="ini-busca-resultados" role="listbox" aria-label="Resultados de búsqueda">
            {resultados.length > 0 ? (
              resultados.map((seccion) => (
                <button
                  key={seccion.to}
                  type="button"
                  role="option"
                  aria-selected="false"
                  className="ini-busca-opcion"
                  onMouseDown={(evento) => evento.preventDefault()}
                  onClick={() => ir(seccion.to)}
                >
                  {seccion.titulo}
                </button>
              ))
            ) : (
              <p className="ini-busca-vacio">Sin resultados para «{consulta.trim()}»</p>
            )}
          </div>
        ) : null}
      </div>

      <div className="ini-barra-acciones">
        <div className="ini-desplegable" ref={refNotif}>
          <button
            type="button"
            className="ini-barra-campana"
            onClick={alternarNotif}
            aria-label={`Notificaciones${noLeidas > 0 ? `, ${noLeidas} sin leer` : ''}`}
            aria-haspopup="menu"
            aria-expanded={notifAbierta}
          >
            <Bell size={19} strokeWidth={2.1} aria-hidden="true" />
            {noLeidas > 0 ? (
              <span className="ini-barra-contador" aria-hidden="true">
                {noLeidas}
              </span>
            ) : null}
          </button>
          {notifAbierta ? <MenuNotificaciones onCerrar={cerrarNotif} /> : null}
        </div>

        <div className="ini-desplegable" ref={refPerfil}>
          <button
            type="button"
            className="ini-barra-perfil"
            onClick={alternarPerfil}
            aria-label={`Menú de perfil de ${nombreCompleto}`}
            aria-haspopup="menu"
            aria-expanded={perfilAbierto}
          >
            <img className="ini-barra-foto" src={fotoPerfil} alt={nombreCompleto} />
          </button>
          {perfilAbierto ? <MenuPerfil onCerrar={cerrarPerfil} /> : null}
        </div>
      </div>
    </header>
  )
}
