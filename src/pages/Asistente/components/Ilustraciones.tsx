import type { JSX } from 'react'
import type { TipoEntidad } from '../motor/tipos'

/**
 * Ilustraciones propias del asistente (SVG en línea, sin imágenes externas).
 * Usan solo la paleta del asistente: azul profundo, cian, verde y grises.
 */
const AZUL = '#172B46'
const CIAN = '#22A6C7'
const VERDE = '#27B879'
const GRIS = '#E9EFF6'

function Suelo() {
  return <ellipse cx="100" cy="116" rx="84" ry="7" fill={GRIS} />
}

function Hoja({ x, y, escala = 1 }: { x: number; y: number; escala?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <path d="M0 0c-10-2-17-9-17-19 11 0 19 7 17 19Z" fill={VERDE} />
      <path d="M0 0c0-8 3-14 8-18" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Hogar() {
  return (
    <>
      <circle cx="148" cy="30" r="14" fill={CIAN} opacity="0.2" />
      <Suelo />
      <rect x="52" y="58" width="76" height="56" rx="4" fill="#fff" stroke={AZUL} strokeWidth="2.4" />
      <path d="M44 62 90 24l46 38Z" fill={AZUL} />
      <rect x="82" y="86" width="16" height="28" rx="3" fill={VERDE} />
      <rect x="60" y="70" width="14" height="14" rx="2" fill={CIAN} opacity="0.85" />
      <rect x="106" y="70" width="14" height="14" rx="2" fill={CIAN} opacity="0.85" />
      <path d="M150 114v-22" stroke={AZUL} strokeWidth="2.4" strokeLinecap="round" />
      <Hoja x={150} y={96} escala={1.15} />
      <Hoja x={150} y={104} escala={0.8} />
    </>
  )
}

function Empresa() {
  return (
    <>
      <Suelo />
      <rect x="44" y="40" width="48" height="74" rx="4" fill={AZUL} />
      <rect x="98" y="62" width="58" height="52" rx="4" fill={CIAN} />
      {[0, 1, 2, 3].map((fila) =>
        [0, 1].map((col) => (
          <rect key={`a${fila}${col}`} x={52 + col * 20} y={48 + fila * 16} width="11" height="9" rx="1.6" fill="#fff" opacity="0.9" />
        )),
      )}
      {[0, 1].map((fila) =>
        [0, 1, 2].map((col) => (
          <rect key={`b${fila}${col}`} x={106 + col * 16} y={70 + fila * 18} width="10" height="9" rx="1.6" fill="#fff" opacity="0.92" />
        )),
      )}
      <rect x="132" y="42" width="12" height="20" rx="2" fill={AZUL} />
      <path d="M138 36c-8-6 6-10-2-18" stroke={VERDE} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  )
}

function Organizacion() {
  return (
    <>
      <Suelo />
      <path d="M48 56 100 26l52 30Z" fill={AZUL} />
      <rect x="52" y="60" width="96" height="7" rx="2" fill={CIAN} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={60 + i * 24} y="70" width="10" height="34" rx="3" fill="#fff" stroke={AZUL} strokeWidth="2.2" />
      ))}
      <rect x="46" y="106" width="108" height="8" rx="2.5" fill={AZUL} />
      <path d="M100 26V10" stroke={AZUL} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M100 10h18l-5 6 5 6h-18Z" fill={VERDE} />
    </>
  )
}

function Proyecto() {
  return (
    <>
      <Suelo />
      <path d="M40 112 100 36l60 76Z" fill={VERDE} />
      <path d="M100 36l24 76H76Z" fill={AZUL} opacity="0.18" />
      <path d="M88 112c0-12 5-20 12-26 7 6 12 14 12 26Z" fill="#fff" />
      <path d="M30 40c20 12 40 12 70-4s60-4 80 8" stroke={AZUL} strokeWidth="2" fill="none" strokeLinecap="round" />
      {[44, 68, 100, 132, 156].map((x, i) => (
        <circle key={x} cx={x} cy={[46, 46, 36, 40, 46][i]} r="4" fill={i % 2 ? CIAN : '#fff'} stroke={AZUL} strokeWidth="1.6" />
      ))}
      <path d="M100 36V20" stroke={AZUL} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M100 20h14l-4 5 4 5h-14Z" fill={CIAN} />
    </>
  )
}

const ESCENAS: Record<TipoEntidad, () => JSX.Element> = {
  hogar: Hogar,
  empresa: Empresa,
  organizacion: Organizacion,
  proyecto: Proyecto,
}

export function IlustracionEntidad({ tipo }: { tipo: TipoEntidad }) {
  const Escena = ESCENAS[tipo]
  return (
    <svg className="asi-ilustracion" viewBox="0 0 200 130" role="presentation" aria-hidden="true" focusable="false">
      <Escena />
    </svg>
  )
}

/** Curvas de nivel abstractas para el encabezado de bienvenida. */
export function CurvasAmbientales() {
  return (
    <svg className="asi-curvas" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round">
        <path d="M10 210C80 160 120 220 190 170S300 120 350 150" stroke={CIAN} strokeWidth="1.6" opacity="0.5" />
        <path d="M10 188C84 138 124 198 194 148S304 98 350 128" stroke={CIAN} strokeWidth="1.6" opacity="0.38" />
        <path d="M10 166C88 116 128 176 198 126S308 76 350 106" stroke={VERDE} strokeWidth="1.6" opacity="0.42" />
        <path d="M10 144C92 94 132 154 202 104S312 54 350 84" stroke={VERDE} strokeWidth="1.6" opacity="0.3" />
        <path d="M10 122C96 72 136 132 206 82S316 32 350 62" stroke={AZUL} strokeWidth="1.4" opacity="0.18" />
      </g>
      <circle cx="268" cy="62" r="34" fill={VERDE} opacity="0.12" />
      <circle cx="268" cy="62" r="18" fill={CIAN} opacity="0.22" />
    </svg>
  )
}
