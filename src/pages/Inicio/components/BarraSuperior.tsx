import { useCallback, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, Search, UserRound, X, Zap } from 'lucide-react'
import { HIJOS_CARBONO, hijoCarbonoActivo } from '../../Calculos/familiaCarbono'
import { HIJOS_HIDRICA, hijoHidricaActivo } from '../../Calculos/familiaHidrica'
import { useNotificaciones } from '../../../context/NotificacionesContext'
import { usePerfil } from '../../../context/PerfilContext'
import { codigoDeRuta, esAdminGeneral, esRutaDeOperacion, puedeEntrar } from '../../../services/acceso'
import { useClickOutside } from '../../../hooks/useClickOutside'
import MenuNotificaciones from './MenuNotificaciones'
import MenuPerfil from './MenuPerfil'
import SelectorNavegacion from './SelectorNavegacion'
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
    titulo: 'Calculadora de carbono',
    to: '/calculos?tipo=carbono',
    claves: 'calculo calculos huella carbono emisiones procedimiento',
    codigo: ['calculo_carbono.ver', 'calculo_carbono.crear'],
  },
  { titulo: 'Calculadora hídrica', to: '/calculos?tipo=hidrica', claves: 'calculo calculos huella hidrica agua procedimiento', codigo: ['calculo_hidrico.ver', 'calculo_hidrico.crear'] },
  {
    titulo: 'Histórico hídrico',
    to: '/calculos?tipo=hidrica-historico',
    claves: 'historico huella hidrica comparativa periodos subio bajo',
    codigo: 'meta_hidrica.ver',
  },
  {
    titulo: 'Metas y alertas hídricas',
    to: '/calculos?tipo=hidrica-metas',
    claves: 'metas alertas huella hidrica reduccion cumplimiento',
    codigo: 'meta_hidrica.ver',
  },
  {
    titulo: 'Reportes hídricos',
    to: '/calculos?tipo=hidrica-reportes',
    claves: 'reportes huella hidrica informes pdf',
    codigo: 'calculo_hidrico.ver',
  },
  {
    titulo: 'Datos de actividad',
    to: '/datos-actividad',
    claves: 'datos actividad registro medicion cantidad documento fuente alcance',
    codigo: 'dato_actividad.ver',
  },
  {
    titulo: 'Mis reportes',
    to: '/mis-reportes',
    claves: 'mis reportes graficos analista calculos detalle carbono hidrica',
    codigo: ['calculo_carbono.ver', 'calculo_hidrico.ver'],
  },
  { titulo: 'Reportes de carbono', to: '/reportes', claves: 'reportes carbono informes pdf descargas analitica', codigo: 'calculo_carbono.ver' },
  { titulo: 'Configuración', to: '/configuracion', claves: 'configuracion preferencias tema idioma' },
  { titulo: 'Ayuda', to: '/ayuda', claves: 'ayuda faq preguntas guias contacto' },
  { titulo: 'Guías', to: '/guias', claves: 'guias orientacion' },
  { titulo: 'Mi perfil', to: '/perfil', claves: 'perfil usuario datos personales' },
  { titulo: 'Notificaciones', to: '/perfil/notificaciones', claves: 'notificaciones historial avisos' },
  { titulo: 'Seguridad', to: '/perfil/seguridad', claves: 'seguridad contrasena password clave' },
  { titulo: 'Preferencias', to: '/perfil/preferencias', claves: 'preferencias notificaciones ajustes' },
  { titulo: 'Gestión de usuarios', to: '/gestion/usuarios', claves: 'gestion usuarios administrar', codigo: 'usuario.ver' },
  { titulo: 'Centros', to: '/gestion/centros', claves: 'gestion centros formacion', codigo: 'centro.ver' },
  { titulo: 'Gestión de perfiles', to: '/gestion/perfiles', claves: 'gestion perfiles administrar', codigo: 'rol.ver' },
  { titulo: 'Roles y permisos', to: '/gestion/roles-permisos', claves: 'roles permisos gestion seguridad', codigo: 'rol.ver' },
  { titulo: 'Organizaciones', to: '/gestion/organizaciones', claves: 'organizaciones sedes departamentos municipios empresas', codigo: 'organizacion.ver' },
  { titulo: 'Alcances 1, 2 y 3', to: '/gestion/catalogos?seccion=cadena', claves: 'alcances actividades fuentes factores emision calculadora huella carbono', codigo: 'alcance_emision.ver' },
  { titulo: 'Nombres de alcance', to: '/gestion/catalogos?seccion=alcances', claves: 'catalogo alcance emision carbono', codigo: 'alcance_emision.ver' },
  { titulo: 'Metodologías', to: '/gestion/catalogos?seccion=metodologias', claves: 'metodologias catalogo huella carbono', codigo: 'metodologia.ver' },
  { titulo: 'Factores de emisión', to: '/gestion/catalogos?seccion=factores', claves: 'factores emision catalogo huella carbono', codigo: 'factor_emision.ver' },
  { titulo: 'Unidades de medida', to: '/gestion/unidades-medida', claves: 'unidades medida catalogo huella carbono', codigo: 'unidad_medida.ver' },
  { titulo: 'Tipos de agua', to: '/gestion/catalogos?seccion=tipos-agua', claves: 'tipos agua catalogo huella', codigo: 'tipo_agua.ver' },
  { titulo: 'Componentes hídricos', to: '/gestion/catalogos?seccion=componentes', claves: 'componentes hidricos catalogo agua', codigo: 'componente_hidrico.ver' },
  { titulo: 'Parámetros hídricos', to: '/gestion/catalogos?seccion=parametros', claves: 'parametros hidricos catalogo agua', codigo: 'parametro_hidrico.ver' },
  { titulo: 'Criterios de agua gris', to: '/gestion/catalogos?seccion=criterios-calidad', claves: 'catalogo criterio calidad agua gris', codigo: 'parametro_hidrico.ver' },
  { titulo: 'Productos hídricos', to: '/gestion/catalogos?seccion=productos-hidricos', claves: 'productos hidricos factores agua arroz cafe catalogo', codigo: 'producto_hidrico.ver' },
  { titulo: 'Léxico de la guía', to: '/gestion/catalogos?seccion=lexico', claves: 'catalogo asistente lexico terminos', codigo: 'asistente_lexico.ver' },
]

/** Etiquetas visibles, también al entrar por un enlace directo o volver en el navegador. */
function ubicacion(pathname: string, search: string): [string, string] {
  const hijoHidrico = hijoHidricaActivo(pathname, search)
  const hidrica = HIJOS_HIDRICA.find(({ id }) => id === hijoHidrico)
  if (hidrica) return ['Huella hídrica', hidrica.etiqueta]
  const hijoCarbono = hijoCarbonoActivo(pathname, search)
  const carbono = HIJOS_CARBONO.find(({ id }) => id === hijoCarbono)
  if (carbono) return ['Huella de carbono', carbono.etiqueta]
  if (pathname === '/gestion/catalogos') {
    const seccion = new URLSearchParams(search).get('seccion')
    return ['Catálogos', SECCIONES.find((s) => s.to === `${pathname}?seccion=${seccion}`)?.titulo ?? 'Consulta']
  }
  if (pathname.startsWith('/gestion/organizaciones/')) {
    return ['Organizaciones', pathname.includes('/sedes/') ? 'Procesos de sede' : 'Detalle']
  }
  const titulo = SECCIONES.find((s) => s.to === pathname)?.titulo ?? 'Panel'
  return [pathname.startsWith('/gestion/') ? 'Gestión' : 'Mi espacio', titulo]
}

/** Quita acentos y pasa a minúsculas para comparar búsquedas. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Atajos del menú lateral; los procedimientos completos siguen en el árbol de módulos. */
export function AccionesHuellas({ onCerrar }: { onCerrar: () => void }) {
  const { pathname, search } = useLocation()
  const { puede, rol } = usePerfil()
  const opera = !esAdminGeneral(rol)
  const carbono = hijoCarbonoActivo(pathname, search)
  const hidrica = hijoHidricaActivo(pathname, search)
  const [ampliados, setAmpliados] = useState(false)
  const enFamilia = Boolean(carbono || hidrica)
  const calculos = [
    { etiqueta: 'Huella de Carbono', to: '/calculos?tipo=carbono', disponible: opera && (puede('calculo_carbono.crear') || puede('calculo_carbono.ver')), activo: !!carbono && carbono !== 'reportes' },
    { etiqueta: 'Huella Hídrica', to: '/calculos?tipo=hidrica', disponible: opera && (puede('calculo_hidrico.crear') || puede('calculo_hidrico.ver')), activo: !!hidrica && hidrica !== 'reportes' },
  ].filter((destino) => destino.disponible)
  const reportes = [
    { etiqueta: 'Mis reportes', to: '/mis-reportes', disponible: opera && (puede('calculo_carbono.ver') || puede('calculo_hidrico.ver')), activo: pathname === '/mis-reportes' },
    { etiqueta: 'Reportes de carbono', to: '/reportes', disponible: opera && puede('calculo_carbono.ver'), activo: carbono === 'reportes' },
    { etiqueta: 'Reportes hídricos', to: '/calculos?tipo=hidrica-reportes', disponible: opera && puede('calculo_hidrico.ver'), activo: hidrica === 'reportes' },
  ].filter((destino) => destino.disponible)
  if (!calculos.length && !reportes.length) return null
  return <nav className="geo-atajos" aria-label="Accesos rápidos">
    {enFamilia && <button type="button" className="geo-atajos-resumen"
      aria-expanded={ampliados} aria-controls={ampliados ? 'panel-atajos-huella' : undefined}
      onClick={() => setAmpliados((valor) => !valor)}>
      <Zap size={16} aria-hidden="true" /> Accesos rápidos <ChevronDown size={14} aria-hidden="true" />
    </button>}
    {(!enFamilia || ampliados) && <div id="panel-atajos-huella" className="geo-atajos-lista">
    <SelectorNavegacion key={`c-${pathname}${search}`} etiqueta="Calcular Huella" destinos={calculos} cta onNavegar={onCerrar} />
    <SelectorNavegacion key={`r-${pathname}${search}`} etiqueta="Reportes" destinos={reportes} onNavegar={onCerrar} />
    </div>}
  </nav>
}

/** Título de la cabecera: la marca ya está en el lateral, aquí se muestra dónde está el usuario. */
export function UbicacionCabecera() {
  const { pathname, search } = useLocation()
  const [grupo, seccion] = ubicacion(pathname, search)
  return (
    <div className="sigeca-cabecera__titulo" role="group" aria-label="Ubicación actual">
      <span>{grupo}</span>
      <strong>{seccion}</strong>
    </div>
  )
}

/** Buscador de secciones de la cabecera; Ctrl+K lo enfoca desde cualquier vista. */
export function BuscadorSecciones() {
  const placeholder = 'Buscar sección…'
  const navigate = useNavigate()
  const { puede, permisos, rol } = usePerfil()
  const adminGeneral = esAdminGeneral(rol)

  const buscadorRef = useRef<HTMLInputElement>(null)
  const [consulta, setConsulta] = useState('')
  const [foco, setFoco] = useState(false)
  const [seleccion, setSeleccion] = useState(0)
  const refBuscador = useClickOutside<HTMLDivElement>(() => setFoco(false), foco)

  const resultados = useMemo(() => {
    const texto = normalizar(consulta.trim())
    if (!texto) return []
    return SECCIONES.filter((seccion) => {
      const ruta = seccion.to.split('?')[0]
      if (adminGeneral && esRutaDeOperacion(ruta)) return false
      if (!puedeEntrar(permisos, codigoDeRuta(ruta))) return false
      if (seccion.codigo) {
        const codigos = typeof seccion.codigo === 'string' ? [seccion.codigo] : seccion.codigo
        if (!codigos.some((codigo) => puede(codigo))) return false
      }
      return normalizar(seccion.titulo).includes(texto) || normalizar(seccion.claves).includes(texto)
    }).slice(0, 6)
  }, [adminGeneral, consulta, permisos, puede])

  const ir = (to: string) => {
    setConsulta('')
    setSeleccion(0)
    setFoco(false)
    navigate(to)
  }

  const manejarTeclas = (evento: ReactKeyboardEvent<HTMLInputElement>) => {
    if ((evento.key === 'ArrowDown' || evento.key === 'ArrowUp') && resultados.length) {
      evento.preventDefault()
      setFoco(true)
      setSeleccion((i) => (i + (evento.key === 'ArrowDown' ? 1 : -1) + resultados.length) % resultados.length)
    } else if (evento.key === 'Enter' && panelVisible && resultados.length > 0) {
      evento.preventDefault()
      ir(resultados[indiceActivo].to)
    } else if (evento.key === 'Escape' && panelVisible) {
      evento.stopPropagation()
      evento.preventDefault()
      setConsulta('')
      setFoco(false)
    }
  }

  const panelVisible = foco && consulta.trim().length > 0
  const indiceActivo = Math.min(seleccion, resultados.length - 1)

  return (
      <div className="ini-busca sigeca-busca" ref={refBuscador} onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setFoco(false)
      }}>
        <Search className="ini-busca-icono" size={16} strokeWidth={2.2} aria-hidden="true" />
        <input
          id="panel-buscar"
          ref={buscadorRef}
          className="ini-busca-input"
          type="search"
          value={consulta}
          onChange={(evento) => { setConsulta(evento.target.value); setSeleccion(0); setFoco(true) }}
          onFocus={() => setFoco(true)}
          onKeyDown={manejarTeclas}
          placeholder="Buscar sección"
          aria-label={placeholder}
          aria-expanded={panelVisible}
          role="combobox"
          aria-controls={panelVisible ? 'ini-busca-resultados' : undefined}
          aria-activedescendant={panelVisible && indiceActivo >= 0 ? `ini-resultado-${indiceActivo}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
        />
        <kbd className="ini-busca-atajo">Ctrl + K</kbd>
        {consulta ? (
          <button
            type="button"
            className="ini-busca-limpiar"
            onClick={() => { setConsulta(''); buscadorRef.current?.focus() }}
            aria-label="Limpiar búsqueda"
          >
            <X size={14} strokeWidth={2.4} aria-hidden="true" />
          </button>
        ) : null}

        {panelVisible ? (
          <div className="ini-busca-panel" id="ini-busca-resultados" role="listbox" aria-label="Resultados de búsqueda">
            {resultados.length > 0 ? (
              resultados.map((seccion, i) => (
                <button
                  key={seccion.to}
                  type="button"
                  role="option"
                  id={`ini-resultado-${i}`}
                  aria-selected={i === indiceActivo}
                  tabIndex={-1}
                  onMouseEnter={() => setSeleccion(i)}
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
  )
}

export function CuentaCabecera() {
  const { perfil } = usePerfil()
  const { noLeidas } = useNotificaciones()
  const [menu, setMenu] = useState<'notificaciones' | 'perfil' | null>(null)
  const cerrarMenu = useCallback(() => setMenu(null), [])
  const notifAbierta = menu === 'notificaciones'
  const perfilAbierto = menu === 'perfil'
  const refNotif = useClickOutside<HTMLDivElement>(cerrarMenu, notifAbierta)
  const refPerfil = useClickOutside<HTMLDivElement>(cerrarMenu, perfilAbierto)
  const nombreCompleto = `${perfil.nombre} ${perfil.apellidos}`.trim()

  return (
    <div className="sigeca-cuenta" role="group" aria-label="Cuenta y notificaciones">
      <div className="ini-barra-acciones" onKeyDown={(evento) => {
        if (evento.key !== 'Escape' || (!perfilAbierto && !notifAbierta)) return
        evento.stopPropagation()
        evento.preventDefault()
        const contenedor = perfilAbierto ? refPerfil : refNotif
        cerrarMenu()
        contenedor.current?.querySelector('button')?.focus()
      }}>
        <div className="ini-desplegable" ref={refNotif} onBlur={(evento) => {
          if (!evento.currentTarget.contains(evento.relatedTarget)) cerrarMenu()
        }}>
          <button
            type="button"
            className="ini-barra-campana"
            onClick={() => setMenu(notifAbierta ? null : 'notificaciones')}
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
          {notifAbierta ? <MenuNotificaciones onCerrar={() => {
            cerrarMenu()
            refNotif.current?.querySelector('button')?.focus()
          }} /> : null}
        </div>

        <div className="ini-desplegable" ref={refPerfil} onBlur={(evento) => {
          if (!evento.currentTarget.contains(evento.relatedTarget)) cerrarMenu()
        }}>
          <button
            type="button"
            className="ini-barra-perfil"
            onClick={() => setMenu(perfilAbierto ? null : 'perfil')}
            aria-label={`Menú de perfil de ${nombreCompleto}`}
            aria-haspopup="menu"
            aria-expanded={perfilAbierto}
          >
            <UserRound size={17} aria-hidden="true" />
            <span className="ini-barra-nombre">{perfil.nombre || 'Mi perfil'}</span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          {perfilAbierto ? <MenuPerfil onCerrar={cerrarMenu} /> : null}
        </div>
      </div>
    </div>
  )
}
