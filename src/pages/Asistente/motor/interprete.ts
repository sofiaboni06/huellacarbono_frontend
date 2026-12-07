import { fuentesDe } from './conocimiento.ts'
import { TERMINOS_LEXICO } from './lexico.generado.ts'
import type { Deteccion, TerminoLexico, TipoEntidad } from './tipos.ts'

/**
 * Capa de interpretación («IA»).
 *
 * Esta implementación es local: lee el texto con un léxico de raíces de palabras
 * y devuelve fuentes *candidatas* con la frase que las originó. No clasifica por
 * alcance (eso lo decide `reglas.ts` con las respuestas del usuario) y no
 * inventa nada: si no reconoce una fuente, no la propone y el asistente la
 * pregunta. Un modelo de lenguaje del backend puede reemplazar esta función
 * manteniendo el mismo contrato (`Deteccion[]`), ver `motor/index.ts`.
 */

/** Minúsculas y sin tildes, conservando la longitud para mapear posiciones. */
export function normalizar(texto: string): string {
  return texto
    .split('')
    .map((letra) => letra.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().charAt(0) || ' ')
    .join('')
}

function escapar(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const NEGACION = /\b(no|sin|ningun[oa]?s?|ni|nunca|jamas)\b/

interface Clausula {
  inicio: number
  original: string
  normal: string
}

function clausulas(texto: string, normal: string): Clausula[] {
  const lista: Clausula[] = []
  const regla = /[^.;,\n:!?]+/g
  let encontrado = regla.exec(normal)
  while (encontrado) {
    lista.push({
      inicio: encontrado.index,
      original: texto.slice(encontrado.index, encontrado.index + encontrado[0].length).trim(),
      normal: encontrado[0],
    })
    encontrado = regla.exec(normal)
  }
  return lista
}

const REGLAS = new Map<string, RegExp>()

function regla(clave: string, completa: boolean): RegExp {
  const llave = `${completa ? 'p' : 'r'}|${clave}`
  let encontrada = REGLAS.get(llave)
  if (!encontrada) {
    encontrada = completa
      ? new RegExp(`(?<![a-z0-9])${escapar(clave)}(?![a-z0-9])`)
      : new RegExp(`(?<![a-z])${escapar(clave)}`)
    REGLAS.set(llave, encontrada)
  }
  return encontrada
}

/** `completa`: palabra o frase entera (vocabulario del CSV); si no, prefijo de palabra (raíces). */
function buscar(clausula: Clausula, clave: string, completa = false): number {
  const resultado = regla(clave, completa).exec(clausula.normal)
  if (!resultado) return -1
  const previo = clausula.normal.slice(Math.max(0, resultado.index - 30), resultado.index)
  return NEGACION.test(previo) ? -2 : resultado.index
}

interface VocabularioFuente {
  altas: string[]
  medias: string[]
}

let lexicoActivo: TerminoLexico[] = TERMINOS_LEXICO
let porFuente: Map<string, TerminoLexico[]> | null = null

/**
 * Cambia el léxico que usa el intérprete (p. ej. el que entrega el backend).
 * Con `null` vuelve al que viaja con la aplicación.
 */
export function usarLexico(terminos: TerminoLexico[] | null): void {
  lexicoActivo = terminos ?? TERMINOS_LEXICO
  porFuente = null
}

/** Vocabulario del CSV para una fuente y un tipo de entidad, ya normalizado. */
function vocabulario(fuenteId: string, tipo: TipoEntidad): VocabularioFuente {
  if (!porFuente) {
    porFuente = new Map()
    for (const termino of lexicoActivo) {
      const lista = porFuente.get(termino.fuenteId) ?? []
      lista.push({ ...termino, termino: normalizar(termino.termino).trim() })
      porFuente.set(termino.fuenteId, lista)
    }
  }
  const aplicables = (porFuente.get(fuenteId) ?? []).filter((item) => !item.entidades || item.entidades.includes(tipo))
  return {
    altas: aplicables.filter((item) => item.confianza === 'alta').map((item) => item.termino),
    medias: aplicables.filter((item) => item.confianza === 'media').map((item) => item.termino),
  }
}

/** Fuentes que el texto menciona, en el orden en que aparecen. */
export function interpretar(texto: string, tipo: TipoEntidad): Deteccion[] {
  const limpio = texto.trim()
  if (!limpio) return []
  const normal = normalizar(limpio)
  const partes = clausulas(limpio, normal)
  const encontradas = new Map<string, Deteccion>()

  for (const fuente of fuentesDe(tipo)) {
    const lexico = vocabulario(fuente.id, tipo)
    for (const clausula of partes) {
      let posicion = -1
      let confianza: Deteccion['confianza'] = 'alta'
      const candidatos: [string, boolean][] = [
        ...fuente.claves.map((clave): [string, boolean] => [clave, false]),
        ...lexico.altas.map((clave): [string, boolean] => [clave, true]),
      ]
      for (const [clave, completa] of candidatos) {
        const indice = buscar(clausula, clave, completa)
        if (indice >= 0 && (posicion < 0 || indice < posicion)) posicion = indice
      }
      if (posicion < 0) {
        const excluida = (fuente.excluyeSiClausula ?? []).some((raiz) => clausula.normal.includes(raiz))
        if (!excluida) {
          const ambiguos: [string, boolean][] = [
            ...(fuente.clavesAmbiguas ?? []).map((clave): [string, boolean] => [clave, false]),
            ...lexico.medias.map((clave): [string, boolean] => [clave, true]),
          ]
          for (const [clave, completa] of ambiguos) {
            const indice = buscar(clausula, clave, completa)
            if (indice >= 0 && (posicion < 0 || indice < posicion)) posicion = indice
          }
          confianza = 'media'
        }
      }
      if (posicion < 0) continue
      const global = clausula.inicio + posicion
      const previa = encontradas.get(fuente.id)
      if (previa && previa.confianza === 'alta' && previa.posicion <= global) continue
      if (previa && previa.confianza === confianza && previa.posicion <= global) continue
      encontradas.set(fuente.id, {
        fuenteId: fuente.id,
        evidencia: clausula.original.length > 110 ? `${clausula.original.slice(0, 107)}…` : clausula.original,
        posicion: global,
        confianza,
      })
    }
  }

  return [...encontradas.values()].sort((a, b) => a.posicion - b.posicion)
}

/** Une detecciones nuevas con las previas sin repetir fuentes. */
export function fusionarDetecciones(previas: Deteccion[], nuevas: Deteccion[], desplazamiento: number): Deteccion[] {
  const mapa = new Map(previas.map((item) => [item.fuenteId, item]))
  for (const nueva of nuevas) {
    const existente = mapa.get(nueva.fuenteId)
    if (!existente || (existente.confianza === 'media' && nueva.confianza === 'alta')) {
      mapa.set(nueva.fuenteId, { ...nueva, posicion: nueva.posicion + desplazamiento })
    }
  }
  return [...mapa.values()].sort((a, b) => a.posicion - b.posicion)
}
