import {
  BedDouble,
  Flame,
  FlaskConical,
  Fuel,
  Plane,
  Route,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Trash2,
  Truck,
  User,
  Users,
  Utensils,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Actor, Alcance, IconoFuente } from '../motor/tipos'

const ICONOS: Record<IconoFuente, LucideIcon> = {
  electricidad: Zap,
  calor: Flame,
  vehiculo: Truck,
  combustion: Fuel,
  refrigerante: Snowflake,
  proceso: FlaskConical,
  transporte: Route,
  compras: ShoppingBag,
  viaje: Plane,
  personas: Users,
  residuos: Trash2,
  comida: Utensils,
  hotel: BedDouble,
}

export function IconoDeFuente({ icono, size = 18 }: { icono: IconoFuente; size?: number }) {
  const Icono = ICONOS[icono]
  return <Icono size={size} strokeWidth={1.9} aria-hidden="true" />
}

export function PildoraAlcance({ alcance }: { alcance: Alcance | null }) {
  if (!alcance) return <span className="asi-alcance asi-alcance--ninguno">Sin alcance</span>
  return <span className={`asi-alcance asi-alcance--${alcance}`}>Alcance {alcance}</span>
}

const ORIGEN: Record<Actor, { texto: string; icono: LucideIcon }> = {
  asistente: { texto: 'Sugerida por el asistente', icono: Sparkles },
  reglas: { texto: 'Derivada por las reglas', icono: Route },
  usuario: { texto: 'Según tus respuestas', icono: User },
}

export function EtiquetaOrigen({ origen }: { origen: Actor }) {
  const { texto, icono: Icono } = ORIGEN[origen]
  return (
    <span className={`asi-origen asi-origen--${origen}`}>
      <Icono size={12} strokeWidth={2.2} aria-hidden="true" />
      {texto}
    </span>
  )
}