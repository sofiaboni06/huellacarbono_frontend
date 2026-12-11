import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Calculator, ChevronDown, Droplet, Leaf } from 'lucide-react'
import { useClickOutside } from '../../../hooks/useClickOutside'

interface Destino {
  etiqueta: string
  to: string
  activo: boolean
}

/** Un destino autorizado es un enlace; dos destinos se revelan sin cambiar de vista. */
export default function SelectorNavegacion({ etiqueta, destinos, cta = false, onNavegar }: {
  etiqueta: string
  destinos: Destino[]
  cta?: boolean
  onNavegar: () => void
}) {
  const [abierto, setAbierto] = useState(false)
  const cerrar = useCallback(() => setAbierto(false), [])
  const contenedor = useClickOutside<HTMLDivElement>(cerrar, abierto)
  const disparador = useRef<HTMLButtonElement>(null)
  if (!destinos.length) return null
  const clase = cta ? 'geo-navbar-cta' : 'geo-navbar-enlace'
  const Icono = cta ? Calculator : BarChart3
  const contenido = <><Icono size={16} aria-hidden="true" />{etiqueta}</>
  if (destinos.length === 1) {
    return <Link to={destinos[0].to} className={clase} onClick={onNavegar}
      aria-current={!cta && destinos[0].activo ? 'page' : undefined}>{contenido}</Link>
  }
  const id = `geo-destinos-${cta ? 'calculo' : 'reportes'}`
  return (
    <div className="geo-navbar-selector" ref={contenedor}
      onBlur={(evento) => { if (!evento.currentTarget.contains(evento.relatedTarget)) cerrar() }}
      onKeyDown={(evento) => {
        if (evento.key === 'Escape' && abierto) {
          evento.preventDefault()
          evento.stopPropagation()
          cerrar()
          disparador.current?.focus()
        }
      }}>
      <button type="button" ref={disparador} className={clase} aria-expanded={abierto}
        data-actual={!cta && destinos.some((destino) => destino.activo)}
        aria-controls={abierto ? id : undefined} onClick={() => setAbierto(!abierto)}>
        {contenido}<ChevronDown size={13} aria-hidden="true" />
      </button>
      {abierto && (
        <div className="geo-navbar-opciones" role="group" id={id} aria-label={etiqueta}>
          {destinos.map(({ to, etiqueta: nombre, activo }) => (
            <Link key={to} to={to} aria-current={activo && !cta ? 'page' : undefined} onClick={() => { cerrar(); onNavegar() }}>
              {to.includes('hidrica') ? <Droplet size={17} aria-hidden="true" /> : <Leaf size={17} aria-hidden="true" />}
              {nombre}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
