import type { Alcance, DefinicionFuente, OpcionControl } from './tipos.ts'

/**
 * Motor de reglas: valida cada clasificación por alcance.
 *
 * La IA propone y el usuario responde; esta capa comprueba que la combinación
 * fuente + respuesta sea coherente con los criterios metodológicos. Nunca
 * clasifica por el nombre de la actividad: usa propiedad, control y origen.
 */

export const CRITERIOS: Record<Alcance, string> = {
  1: 'Alcance 1 · emisiones directas de fuentes propias o controladas por la organización.',
  2: 'Alcance 2 · emisiones indirectas por la energía comprada: electricidad, vapor, calor o frío.',
  3: 'Alcance 3 · otras emisiones indirectas de la cadena de valor.',
}

/** Únicas fuentes que pueden ser Alcance 2. */
const ENERGIA_ADQUIRIDA = ['electricidad', 'calor_vapor']

export type EstadoRegla = 'valida' | 'requiere_confirmacion' | 'no_aplica'

export interface ResultadoRegla {
  alcance: Alcance | null
  estado: EstadoRegla
  razones: string[]
}

export function validarClasificacion(fuente: DefinicionFuente, opcion: OpcionControl): ResultadoRegla {
  const razones = [opcion.razon]
  if (opcion.alcance === null) return { alcance: null, estado: 'no_aplica', razones }

  razones.push(CRITERIOS[opcion.alcance])
  let estado: EstadoRegla = 'valida'

  if (!fuente.alcancesPermitidos.includes(opcion.alcance)) {
    estado = 'requiere_confirmacion'
    razones.push(`Alcance ${opcion.alcance} no es habitual para «${fuente.nombre}»: confírmalo con tu responsable técnico.`)
  }
  if (opcion.alcance === 2 && !ENERGIA_ADQUIRIDA.includes(fuente.id)) {
    estado = 'requiere_confirmacion'
    razones.push('El Alcance 2 solo aplica a energía comprada (electricidad, vapor, calor o frío).')
  }
  if (opcion.requiereConfirmacion) estado = 'requiere_confirmacion'

  return { alcance: opcion.alcance, estado, razones }
}
