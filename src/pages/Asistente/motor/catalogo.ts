import { buscarFuente } from './conocimiento.ts'
import { normalizar } from './interprete.ts'
import type { FuenteCandidata } from './tipos.ts'
import type { OpcionesPapel } from '../../../services/papelesService'

/**
 * Cruce con los catálogos oficiales de la plataforma.
 *
 * El asistente NO crea actividades, fuentes, factores ni unidades: solo busca,
 * entre las que ya existen para la organización (`/datos-actividad-carbono/opciones`),
 * las que corresponden a cada fuente confirmada. Lo que no encuentra se reporta
 * como «sin coincidencia» para que lo resuelva quien administra los catálogos.
 */

export interface ActividadCatalogo {
  id: string
  codigo: string
  nombre: string
  /** Alcance (1, 2 o 3) que el catálogo asigna a la actividad. */
  alcance: number | null
}

export interface FuenteCatalogo {
  id: string
  codigo: string
  nombre: string
  /** Texto de unidades admitidas que informa el backend, si lo informa. */
  unidades: string
  /** Estado metodológico informado por el backend, si lo informa. */
  estado: string
}

export type EstadoCoincidencia = 'lista' | 'revisar_alcance' | 'sin_coincidencia'

export interface CoincidenciaCatalogo {
  fuenteId: string
  nombre: string
  alcance: number | null
  estado: EstadoCoincidencia
  actividades: ActividadCatalogo[]
  fuentes: FuenteCatalogo[]
  avisos: string[]
}

const MAXIMO_RESULTADOS = 3

function alcanceDe(codigo: string): number | null {
  const encontrado = /[123]/.exec(codigo)
  return encontrado ? Number(encontrado[0]) : null
}

function coincide(texto: string, raices: string[]): boolean {
  const normal = normalizar(texto)
  return raices.some((raiz) => normal.includes(raiz))
}

export function mapearACatalogo(fuentes: FuenteCandidata[], opciones: OpcionesPapel): CoincidenciaCatalogo[] {
  const alcancesPorId = new Map(opciones.alcances.map((item) => [item.id, alcanceDe(`${item.detalle} ${item.nombre}`)]))

  return fuentes.map((candidata) => {
    const def = buscarFuente(candidata.id)
    const raices = def?.catalogo ?? []

    const actividades: ActividadCatalogo[] = opciones.actividadesEmision
      .filter((item) => coincide(`${item.codigo} ${item.nombre}`, raices))
      .map((item) => ({
        id: item.id,
        codigo: item.codigo,
        nombre: item.nombre,
        alcance: alcanceDe(item.alcanceCodigo) ?? alcancesPorId.get(item.alcanceId) ?? null,
      }))
      .sort((a, b) => Number(b.alcance === candidata.alcance) - Number(a.alcance === candidata.alcance))

    const idsActividad = new Set(actividades.map((item) => item.id))
    const vinculadas = new Set(
      opciones.vinculos.filter((item) => idsActividad.has(item.actividadEmisionId)).map((item) => item.fuenteEmisionId),
    )
    const fuentesCatalogo: FuenteCatalogo[] = opciones.fuentes
      .filter((item) => vinculadas.has(item.id) || coincide(`${item.codigo} ${item.nombre}`, raices))
      .sort((a, b) => Number(vinculadas.has(b.id)) - Number(vinculadas.has(a.id)))
      .map((item) => ({
        id: item.id,
        codigo: item.codigo,
        nombre: item.nombre,
        unidades: item.requisitos?.unidades ?? '',
        estado: item.requisitos?.estado ?? '',
      }))

    const avisos: string[] = []
    const alcanceCoincide = actividades.some((item) => item.alcance === candidata.alcance)
    let estado: EstadoCoincidencia = 'lista'

    if (actividades.length === 0 && fuentesCatalogo.length === 0) {
      estado = 'sin_coincidencia'
      avisos.push('No encontramos una actividad o fuente equivalente en el catálogo. Consulta con quien administra los catálogos.')
    } else if (actividades.length > 0 && candidata.alcance !== null && !alcanceCoincide) {
      estado = 'revisar_alcance'
      const delCatalogo = [...new Set(actividades.map((item) => item.alcance).filter((item) => item !== null))].join(', ')
      avisos.push(`El catálogo ubica esta actividad en el alcance ${delCatalogo}; tu diagnóstico sugiere ${candidata.alcance}. Confírmalo antes de registrar.`)
    }

    const noEjecutables = fuentesCatalogo.filter((item) => item.estado && item.estado !== 'EJECUTABLE')
    if (estado !== 'sin_coincidencia' && noEjecutables.length === fuentesCatalogo.length && fuentesCatalogo.length > 0) {
      avisos.push('Las fuentes del catálogo para esta actividad aún no tienen todo definido para calcular. Revisa su ficha al registrar.')
    }

    return {
      fuenteId: candidata.id,
      nombre: candidata.nombre,
      alcance: candidata.alcance,
      estado,
      actividades: actividades.slice(0, MAXIMO_RESULTADOS),
      fuentes: fuentesCatalogo.slice(0, MAXIMO_RESULTADOS),
      avisos,
    }
  })
}
