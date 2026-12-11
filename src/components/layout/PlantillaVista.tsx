import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { mostrarToast } from '../../utils/alertas'
import type { TipoAviso } from '../../utils/alertas'
import type { CSSProperties, ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Landmark, Menu } from 'lucide-react'
import SellosInstitucionales from '../common/SellosInstitucionales'
import RamaCircuito from '../common/RamaCircuito'
import SidebarInicio from '../../pages/Inicio/components/SidebarInicio'
import { BuscadorSecciones, CuentaCabecera, UbicacionCabecera } from '../../pages/Inicio/components/BarraSuperior'
import { usePerfil } from '../../context/PerfilContext'
import headerSaludo from '../../assets/images/header-hojas.jpg'
import { usePreferencias } from '../../context/PreferenciasContext'
import '../../styles/variables.css'
import './PlantillaVista.css'

/** Sin `tipo`, se deduce del texto: éxito por defecto, error si empieza con «No…». */
type AvisoFn = (mensaje: string, tipo?: TipoAviso) => void

interface AvisoValor {
  avisar: AvisoFn
}

/**
 * Aviso (toast SweetAlert2) compartido por toda la aplicación.
 *
 * El proveedor se monta en `App.tsx` (no dentro de `PlantillaVista`) para que
 * cualquier componente — incluidos los encabezados de las páginas, que se
 * renderizan *antes* de la plantilla — pueda emitir un aviso real.
 */
const AvisoContext = createContext<AvisoValor>({
  avisar: () => undefined,
})

/** Emite el toast compartido. Funciona desde cualquier componente. */
export function useAviso(): AvisoFn {
  return useContext(AvisoContext).avisar
}

/** Proveedor global del aviso (se monta una sola vez, en `App.tsx`). */
export function AvisoProvider({ children }: { children: ReactNode }) {
  const avisar = useCallback<AvisoFn>((texto, tipo) => mostrarToast(texto, tipo), [])
  const valor = useMemo<AvisoValor>(() => ({ avisar }), [avisar])

  return <AvisoContext.Provider value={valor}>{children}</AvisoContext.Provider>
}

/** El administrador general no opera un centro: solo asigna. En Inicio la portada ya lo muestra. */
function ApartadoCentro() {
  const { pathname } = useLocation()
  const { rol, centroNombre, regionalNombre, permisosListos } = usePerfil()
  if (pathname === '/inicio') return null
  if (!permisosListos || rol === 'ADMINISTRADOR' || !centroNombre) return null

  return (
    <p className="vst-centro">
      <Landmark size={15} strokeWidth={2.2} aria-hidden="true" />
      <span>
        <small>Centro de formación</small>
        <strong>{centroNombre}</strong>
      </span>
      {regionalNombre ? (
        <em>
          <small>Regional</small>
          {regionalNombre}
        </em>
      ) : null}
    </p>
  )
}

const ClaseVistaContext = createContext<(clase: string) => void>(() => undefined)

interface PlantillaVistaProps {
  /** Título del documento durante la estancia en la vista. */
  titulo: string
  /** Clase adicional de la raíz (identifica la vista: cal, rep, prf…). */
  className?: string
  children: ReactNode
}

/**
 * Marco único de la aplicación autenticada.
 * La misma navegación es fija a la izquierda en escritorio y modal en móvil.
 */
export function MarcoAplicacion() {
  const { pathname, search, key } = useLocation()
  const { tema, hojasVisibles, animacionesActivas } = usePreferencias()
  const [entradaDelCajon, setEntradaDelCajon] = useState<string | null>(null)
  const [escritorio, setEscritorio] = useState(() => window.matchMedia?.('(min-width: 960px)').matches ?? true)
  const lateralAbierto = !escritorio && entradaDelCajon === key
  // También cierra al usar Atrás/Adelante; volver a la entrada no reabre el cajón.
  if (entradaDelCajon !== null && !lateralAbierto) setEntradaDelCajon(null)
  const [claseVista, setClaseVista] = useState('')
  const esInicio = pathname === '/inicio'
  const cerrarLateral = useCallback(() => setEntradaDelCajon(null), [])
  const origen = useRef<HTMLElement | null>(null)
  const origenBusqueda = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const ancho = window.matchMedia?.('(min-width: 960px)')
    if (!ancho) return
    const sincronizar = () => setEscritorio(ancho.matches)
    ancho.addEventListener('change', sincronizar)
    sincronizar()
    return () => ancho.removeEventListener('change', sincronizar)
  }, [])

  const abrirLateral = useCallback(() => {
    if (escritorio) return
    origen.current = document.getElementById('panel-abrir-navegacion')
    setEntradaDelCajon(key)
  }, [escritorio, key])

  useEffect(() => {
    const alAtajo = (evento: KeyboardEvent) => {
      const campo = document.getElementById('panel-buscar')
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault()
        const activo = document.activeElement
        origenBusqueda.current = activo instanceof HTMLElement && activo !== document.body && activo !== campo ? activo : null
        campo?.focus()
      } else if (evento.key === 'Escape' && document.activeElement === campo && origenBusqueda.current?.isConnected) {
        origenBusqueda.current.focus()
        origenBusqueda.current = null
      }
    }
    window.addEventListener('keydown', alAtajo)
    return () => window.removeEventListener('keydown', alAtajo)
  }, [])

  useEffect(() => {
    if (!lateralAbierto) return
    const lateral = document.getElementById('panel-navegacion')
    const scrollAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    lateral?.querySelector<HTMLElement>('.ini-lateral-cerrar')?.focus()
    const alTeclado = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrarLateral()
      if (evento.key !== 'Tab' || !lateral) return
      const controles = Array.from(lateral.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input'))
        .filter((elemento) => elemento.tabIndex >= 0)
      const primero = controles[0]
      const ultimo = controles[controles.length - 1]
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo?.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero?.focus()
      }
    }
    document.addEventListener('keydown', alTeclado)
    return () => {
      document.removeEventListener('keydown', alTeclado)
      document.body.style.overflow = scrollAnterior
      const disparador = origen.current?.isConnected ? origen.current : document.getElementById('panel-abrir-navegacion')
      disparador?.focus({ preventScroll: true })
    }
  }, [lateralAbierto, cerrarLateral])

  const raiz = `${esInicio ? 'hv-inicio' : 'hv-vista hv-inicio'} ${claseVista}`.trim()

  return (
    <ClaseVistaContext.Provider value={setClaseVista}>
      <div
        className={raiz}
        data-tema={tema}
        data-hojas={hojasVisibles ? 'visibles' : 'ocultas'}
        data-animaciones={animacionesActivas ? 'activas' : 'reducidas'}
      >
        {lateralAbierto && <div className="geo-cajon-velo" aria-hidden="true" onClick={cerrarLateral} />}
        {(escritorio || lateralAbierto) && <SidebarInicio movil={!escritorio} onCerrar={cerrarLateral} />}

        <div
          className="vst-zona ini-zona"
          inert={lateralAbierto}
          style={{ '--ini-header': `url("${headerSaludo}")` } as CSSProperties}
        >
          {esInicio ? (
            <div className="ini-ambiente" aria-hidden="true">
              <span className="ini-onda ini-onda--1" />
              <span className="ini-onda ini-onda--2" />
              <span className="ini-luz-ambiente" />
            </div>
          ) : null}
          <header className="sigeca-cabecera">
            {!escritorio && <button id="panel-abrir-navegacion" className="geo-abrir-lateral"
              type="button" onClick={abrirLateral} aria-label="Abrir menú lateral"
              aria-haspopup="dialog" aria-expanded={lateralAbierto} aria-controls={lateralAbierto ? 'panel-navegacion' : undefined}>
              <Menu size={21} aria-hidden="true" />
            </button>}
            <UbicacionCabecera />
            <RamaCircuito hojas={hojasVisibles} />
            <BuscadorSecciones />
            <SellosInstitucionales />
            <CuentaCabecera key={`${pathname}${search}`} />
          </header>
          <div className="hv-circuito" aria-hidden="true" />
          <main className={esInicio ? 'ini-contenido' : 'vst-contenido'}>
            <ApartadoCentro />
            <Outlet />
          </main>
        </div>

      </div>
    </ClaseVistaContext.Provider>
  )
}

/**
 * Registra la clase y el título de la vista dentro del marco compartido.
 * No pinta otro menú: el navbar es el de `MarcoAplicacion`.
 */
export default function PlantillaVista({ titulo, className = '', children }: PlantillaVistaProps) {
  const setClaseVista = useContext(ClaseVistaContext)

  useEffect(() => {
    const tituloAnterior = document.title
    document.title = titulo
    setClaseVista(className)
    return () => {
      document.title = tituloAnterior
      setClaseVista('')
    }
  }, [titulo, className, setClaseVista])

  return children
}
