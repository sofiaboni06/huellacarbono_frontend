import { buscarFuente } from '../../../Asistente/motor/conocimiento'

/** Tipos de entidad que entiende la guía, en el orden en que se muestran. */
export const ENTIDADES_LEXICO = ['hogar', 'empresa', 'organizacion', 'proyecto'] as const

const ETIQUETA_ENTIDAD: Record<string, string> = {
  hogar: 'Hogar',
  empresa: 'Empresa',
  organizacion: 'Organización',
  proyecto: 'Proyecto o evento',
}

export function etiquetaEntidad(tipo: string): string {
  return ETIQUETA_ENTIDAD[tipo] ?? tipo
}

/** Texto corto para la columna «Aplica a». */
export function resumenEntidades(entidades: string[] | null): string {
  return entidades && entidades.length > 0 ? entidades.map(etiquetaEntidad).join(', ') : 'Todas'
}

/** Nombre legible de una fuente de la guía; si no se conoce, el identificador. */
export function nombreFuenteLexico(id: string): string {
  return buscarFuente(id)?.nombre ?? id
}
