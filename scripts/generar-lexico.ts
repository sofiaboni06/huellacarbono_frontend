/**
 * Convierte los CSV de `src/pages/Asistente/datos/` en `motor/lexico.generado.ts`.
 *
 *   npm run lexico
 *
 * Lee todos los `*.csv` de la carpeta (en orden alfabético): `lexico.csv` es la
 * base y los demás archivos amplían el vocabulario. El backend guarda el mismo
 * léxico (`database/data/asistente_lexico/`) y la guía lo usa cuando está
 * disponible; este archivo generado es el respaldo que viaja con la aplicación.
 *
 * Columnas: termino,fuente,entidades,confianza
 *   - fuente:     id de una fuente de `conocimiento.ts` (electricidad, vehiculos…)
 *   - entidades:  `todas` o lista separada por `|` (hogar|empresa|organizacion|proyecto)
 *   - confianza:  `alta` o `media`
 *
 * El script falla si hay una fuente desconocida o una fila mal formada, para que
 * un error de captura no termine como una sugerencia equivocada al usuario.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { FUENTES } from '../src/pages/Asistente/motor/conocimiento.ts'

const ENTIDADES = ['hogar', 'empresa', 'organizacion', 'proyecto']
const carpeta = new URL('../src/pages/Asistente/', import.meta.url)
const carpetaDatos = fileURLToPath(new URL('datos/', carpeta))
const salida = fileURLToPath(new URL('motor/lexico.generado.ts', carpeta))

const idsFuente = new Set(FUENTES.map((fuente) => fuente.id))
const errores: string[] = []
const vistos = new Set<string>()
const filas: string[] = []

const archivos = readdirSync(carpetaDatos)
  .filter((nombre) => nombre.endsWith('.csv'))
  .sort()

for (const archivo of archivos) {
  const lineas = readFileSync(`${carpetaDatos}${archivo}`, 'utf8').split(/\r?\n/)
  lineas.forEach((linea, indice) => {
    if (indice === 0 || !linea.trim() || linea.startsWith('#')) return
    const donde = `${archivo}, línea ${indice + 1}`
    const [termino = '', fuente = '', entidades = '', confianza = ''] = linea.split(',').map((valor) => valor.trim())

    if (!termino) return void errores.push(`${donde}: término vacío.`)
    if (!idsFuente.has(fuente)) return void errores.push(`${donde}: la fuente «${fuente}» no existe.`)
    if (confianza !== 'alta' && confianza !== 'media') {
      return void errores.push(`${donde}: confianza «${confianza}» no válida (alta o media).`)
    }
    const lista = entidades === 'todas' ? null : entidades.split('|').map((valor) => valor.trim())
    if (lista && (lista.length === 0 || lista.some((valor) => !ENTIDADES.includes(valor)))) {
      return void errores.push(`${donde}: entidades «${entidades}» no válidas.`)
    }

    const clave = `${termino.toLowerCase()}|${fuente}|${entidades}`
    if (vistos.has(clave)) return
    vistos.add(clave)
    filas.push(
      `  { termino: ${JSON.stringify(termino)}, fuenteId: ${JSON.stringify(fuente)}, entidades: ${JSON.stringify(lista)}, confianza: ${JSON.stringify(confianza)} },`,
    )
  })
}

if (errores.length > 0) {
  console.error(`No se generó el léxico:\n${errores.join('\n')}`)
  process.exit(1)
}

writeFileSync(
  salida,
  `// Generado por scripts/generar-lexico.ts desde datos/*.csv. No editar a mano: \`npm run lexico\`.
import type { TerminoLexico } from './tipos.ts'

export const TERMINOS_LEXICO: TerminoLexico[] = [
${filas.join('\n')}
]
`,
)
console.log(`Léxico generado: ${filas.length} términos (${archivos.join(', ')}).`)
