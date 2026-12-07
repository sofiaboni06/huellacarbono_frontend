import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BarChart3, ClipboardList, Clock, FileText, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { usePerfil } from '../../../context/PerfilContext'
import { HIJOS_CARBONO, hijoCarbonoActivo } from '../familiaCarbono'
import type { HijoCarbono } from '../familiaCarbono'
import './MarcoCarbono.css'

const ICONO_HIJO: Record<HijoCarbono['id'], LucideIcon> = {
  procedimiento: ClipboardList,
  asistente: Sparkles,
  datos: BarChart3,
  reportes: FileText,
  historial: Clock,
}

function permitido(
  permiso: string | readonly string[] | undefined,
  puede: (codigo: string) => boolean,
) {
  if (!permiso) return true
  const codigos = Array.isArray(permiso) ? permiso : [permiso]
  return codigos.some((codigo) => puede(codigo))
}

interface MarcoCarbonoProps {
  /** Título de la vista: queda entre la miga y las pestañas. */
  children?: ReactNode
}

/** Migas y pestañas de la familia Carbono, compartidas por sus hijos. */
export default function MarcoCarbono({ children }: MarcoCarbonoProps) {
  const { pathname, search } = useLocation()
  const { puede } = usePerfil()
  const veCalculo = puede('calculo_carbono.ver') || puede('calculo_carbono.crear')
  const activo = hijoCarbonoActivo(pathname, search)
  const hijos = HIJOS_CARBONO.filter((hijo) => permitido(hijo.permiso, puede))

  if (!activo || !veCalculo) return children ?? null

  return (
    <div className="cal-familia">
      <nav aria-label="Calculadora, carbono y procedimientos">
        <p className="cal-familia-ruta">
          <span>Calculadora</span>
          <span aria-hidden="true">/</span>
          <b>Carbono</b>
        </p>
      </nav>
      {children}
      <div className="cal-familia-hijos" role="list">
        {hijos.map((hijo) => {
          const Icono = ICONO_HIJO[hijo.id]
          return (
            <Link
              key={hijo.id}
              to={hijo.to}
              role="listitem"
              className={`cal-familia-hijo ${activo === hijo.id ? 'activo' : ''}`}
              aria-current={activo === hijo.id ? 'page' : undefined}
            >
              <Icono size={15} strokeWidth={2.2} aria-hidden="true" />
              {hijo.etiqueta}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
