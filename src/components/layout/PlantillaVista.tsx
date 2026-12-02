import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Landmark } from 'lucide-react'
import SidebarInicio from '../../pages/Inicio/components/SidebarInicio'
import BarraSuperior from '../../pages/Inicio/components/BarraSuperior'
import { usePerfil } from '../../context/PerfilContext'
import headerSaludo from '../../assets/images/header-hojas.jpg'
import { usePreferencias } from '../../context/PreferenciasContext'
import '../../styles/variables.css'
import './PlantillaVista.css'

type AvisoFn = (mensaje: string) => void

interface AvisoValor {
  avisar: AvisoFn
  mensaje: string
}

/**
 * Aviso flotante compartido por toda la aplicación.
 *
 * El proveedor se monta en `App.tsx` (no dentro de `PlantillaVista`) para que
 * cualquier componente — incluidos los encabezados de las páginas, que se
 * renderizan *antes* de la plantilla — pueda emitir un aviso real.
 */
const AvisoContext = createContext<AvisoValor>({
  avisar: () => undefined,
  mensaje: '',
})

/** Emite el aviso flotante compartido. Funciona desde cualquier componente. */
export function useAviso(): AvisoFn {
  return useContext(AvisoContext).avisar
}

/** Mensaje visible en este momento; lo consume `PlantillaVista` para pintarlo. */
export function useAvisoActual(): string {
  return useContext(AvisoContext).mensaje
}

/** Proveedor global del aviso (se monta una sola vez, en `App.tsx`). */
export function AvisoProvider({ children }: { children: ReactNode }) {
  const [mensaje, setMensaje] = useState('')

  const avisar = useCallback<AvisoFn>((texto) => setMensaje(texto), [])

  useEffect(() => {
    if (!mensaje) return
    const temporizador = window.setTimeout(() => setMensaje(''), 4200)
    return () => window.clearTimeout(temporizador)
  }, [mensaje])

  const valor = useMemo<AvisoValor>(() => ({ avisar, mensaje }), [avisar, mensaje])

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
 * El menú y la barra superior viven aquí, así que no se desmontan al cambiar de vista.
 */
export function MarcoAplicacion() {
  const { pathname } = useLocation()
  const { tema, hojasVisibles, animacionesActivas } = usePreferencias()
  const aviso = useAvisoActual()
  const [lateralAbierto, setLateralAbierto] = useState(false)
  const [claseVista, setClaseVista] = useState('')
  const esInicio = pathname === '/inicio'
  const cerrarLateral = useCallback(() => setLateralAbierto(false), [])

  useEffect(() => {
    setLateralAbierto(false)
  }, [pathname])

  const raiz = `${esInicio ? 'hv-inicio' : 'hv-vista hv-inicio'} ${claseVista}`.trim()

  return (
    <ClaseVistaContext.Provider value={setClaseVista}>
      <div
        className={raiz}
        data-tema={tema}
        data-hojas={hojasVisibles ? 'visibles' : 'ocultas'}
        data-animaciones={animacionesActivas ? 'activas' : 'reducidas'}
      >
        <SidebarInicio abierto={lateralAbierto} onCerrar={cerrarLateral} />

        {lateralAbierto ? (
          <button type="button" className="ini-velo vst-velo" onClick={cerrarLateral} aria-label="Cerrar menú lateral" />
        ) : null}

        <div
          className="vst-zona ini-zona"
          style={{ '--ini-header': `url("${headerSaludo}")` } as CSSProperties}
        >
          {esInicio ? (
            <div className="ini-ambiente" aria-hidden="true">
              <span className="ini-onda ini-onda--1" />
              <span className="ini-onda ini-onda--2" />
              <span className="ini-luz-ambiente" />
            </div>
          ) : null}
          <div className="hv-circuito" aria-hidden="true">
            <svg className="hv-circuito-trazo" viewBox="0 0 1100 540" preserveAspectRatio="xMaxYMin slice">
              <defs>
                <linearGradient id="hv-ola-azul" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3aa0f6" />
                  <stop offset="42%" stopColor="#1677f2" />
                  <stop offset="100%" stopColor="#0875c9" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hv-ola-verde" x1="1" y1="0" x2="0.1" y2="1">
                  <stop offset="0%" stopColor="#3ee0cf" />
                  <stop offset="55%" stopColor="#12b886" />
                  <stop offset="100%" stopColor="#0f4b50" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hv-ola-brillo" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                fill="url(#hv-ola-azul)"
                d="M1100 70C980 40 940 150 860 190C760 242 840 310 760 370C680 430 780 500 700 540H1100V70Z"
              />
              <path
                fill="url(#hv-ola-verde)"
                d="M1100 210C990 230 1010 320 920 370C820 426 930 490 860 540H1100Z"
              />
              <path
                fill="url(#hv-ola-brillo)"
                d="M1100 70C1000 110 1040 180 960 210C900 232 980 120 900 78C940 40 1040 48 1100 70Z"
              />
              <g fill="none" stroke="#8ecae8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M180 36H320V68H460V36H620V68H760" />
                <path d="M240 68V100H380V68" />
                <path d="M460 68V110H560V78H680" />
                <path d="M620 36V12H740V36" />
                <path d="M760 68V120H860V88H980" />
                <path d="M380 100H420V140H300" />
                <path d="M560 110V148H480" />
                <path d="M860 120H900V150H820" />
                <path d="M980 88V60H1040" />
                <path d="M320 36V14H260" />
              </g>
              <g fill="#1677f2">
                <circle cx="180" cy="36" r="3" />
                <circle cx="320" cy="36" r="3" />
                <circle cx="460" cy="36" r="3" />
                <circle cx="620" cy="36" r="3" />
                <circle cx="760" cy="68" r="3" />
                <circle cx="380" cy="100" r="3" />
                <circle cx="560" cy="110" r="3" />
                <circle cx="680" cy="78" r="3" />
                <circle cx="300" cy="140" r="3" />
                <circle cx="480" cy="148" r="3" />
                <circle cx="860" cy="120" r="3" />
                <circle cx="980" cy="88" r="3" />
                <circle cx="1040" cy="60" r="3" />
                <circle cx="260" cy="14" r="3" />
                <circle cx="740" cy="12" r="3" />
              </g>
              <g fill="none" stroke="#e7f6fc" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M900 150H980V186H1080" />
                <path d="M980 186V220H900" />
                <path d="M1040 150V124H1100" />
              </g>
              <g fill="#f4fbfe">
                <circle cx="900" cy="150" r="3" />
                <circle cx="980" cy="186" r="3" />
                <circle cx="900" cy="220" r="3" />
                <circle cx="1040" cy="124" r="3" />
              </g>
            </svg>
          </div>
          <BarraSuperior
            placeholder="Buscar en tu dashboard..."
            onAlternarLateral={() => setLateralAbierto((valor) => !valor)}
          />
          <main className={esInicio ? 'ini-contenido' : 'vst-contenido'}>
            <ApartadoCentro />
            <Outlet />
          </main>
        </div>

        {aviso ? (
          <div className="vst-aviso" role="status" aria-live="polite">
            {aviso}
          </div>
        ) : null}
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
