import { AZUL, AZUL_CLARO, M, Paginas, TINTA, W, ensamblarPdf } from './generarPdf'
import type { GraficaInforme, ModeloInformeEstadisticas } from '../pages/Reportes/informeEstadisticas'

/**
 * PDF de Estadísticas de huella de carbono.
 * Usa el mismo motor y diseño que el informe de cálculo (`generarPdf.ts`): cabecera,
 * pie con logos, tablas paginadas. Solo dibuja lo que trae el modelo, que a su vez
 * sale de la respuesta mostrada en pantalla.
 */

const GRIS = '#547889'
const ANCHO = W - 2 * M

/** Caracteres que la fuente estándar del PDF (WinAnsi) no tiene. */
function limpiar(texto: string): string {
  return texto.replace(/[   ]/g, ' ').replace(/−/g, '-')
}

function limpiarModelo(modelo: ModeloInformeEstadisticas): ModeloInformeEstadisticas {
  return JSON.parse(JSON.stringify(modelo), (_clave, valor: unknown) =>
    typeof valor === 'string' ? limpiar(valor) : valor,
  ) as ModeloInformeEstadisticas
}

/** Corta un texto en renglones de como máximo `maximo` caracteres. */
function renglones(texto: string, maximo: number): string[] {
  const lineas: string[] = []
  let actual = ''
  for (const palabra of texto.split(/\s+/)) {
    const siguiente = actual ? `${actual} ${palabra}` : palabra
    if (siguiente.length > maximo && actual) {
      lineas.push(actual)
      actual = palabra
    } else {
      actual = siguiente
    }
  }
  if (actual) lineas.push(actual)
  return lineas
}

function dibujarIndicadores(doc: Paginas, modelo: ModeloInformeEstadisticas) {
  const columnas = 3
  const separacion = 8
  const ancho = (ANCHO - separacion * (columnas - 1)) / columnas
  const alto = 74
  doc.ensure(30)
  doc.text('Indicadores principales', M, doc.y, 15, AZUL, true)
  doc.y += 23
  modelo.indicadores.forEach((indicador, indice) => {
    const columna = indice % columnas
    if (columna === 0) doc.ensure(alto + separacion)
    const x = M + columna * (ancho + separacion)
    doc.rect(x, doc.y, ancho, alto, AZUL_CLARO)
    doc.text(indicador.titulo.toUpperCase(), x + 10, doc.y + 9, 6.6, GRIS, true)
    doc.text(indicador.valor, x + 10, doc.y + 24, 14, AZUL, true)
    renglones(indicador.detalle, Math.floor((ancho - 20) / 3.4))
      .slice(0, 3)
      .forEach((linea, i) => doc.text(linea, x + 10, doc.y + 46 + i * 8.5, 6.6, GRIS))
    if (columna === columnas - 1 || indice === modelo.indicadores.length - 1) doc.y += alto + separacion
  })
  doc.y += 6
  doc.paragraph(`Total exacto: ${modelo.totalExacto}`, M, ANCHO, 7.5, 11, GRIS)
  doc.y += 14
}

/** Barras horizontales con el mismo valor que la gráfica de pantalla; sin dato = sin barra. */
function dibujarGrafica(doc: Paginas, grafica: GraficaInforme) {
  const etiqueta = 130
  const textoValor = 120
  const area = ANCHO - etiqueta - textoValor - 10
  const alto = 18
  doc.ensure(52 + Math.min(grafica.barras.length, 6) * alto)
  doc.text(grafica.titulo, M, doc.y, 14, AZUL, true)
  doc.y += 20
  doc.paragraph(grafica.descripcion, M, ANCHO, 7.5, 11, GRIS)
  doc.y += 4
  const maximo = Math.max(0, ...grafica.barras.map((barra) => barra.valor ?? 0))
  for (const barra of grafica.barras) {
    doc.ensure(alto)
    doc.text(renglones(barra.etiqueta, 30)[0] ?? '', M, doc.y + 3, 7.5, TINTA, true)
    if (barra.valor !== null && maximo > 0 && barra.valor > 0) {
      doc.bar(M + etiqueta, doc.y + 2, Math.max(2, (barra.valor / maximo) * area), alto - 6, barra.color)
    }
    doc.text(barra.texto, M + etiqueta + area + 10, doc.y + 3, 7.2, GRIS)
    doc.y += alto
  }
  doc.y += 16
}

/** Genera el PDF de Estadísticas a partir del modelo armado con los datos en pantalla. */
export async function crearPdfEstadisticas(entrada: ModeloInformeEstadisticas): Promise<Blob> {
  const modelo = limpiarModelo(entrada)
  const doc = new Paginas()

  // Portada: identificación y filtros
  doc.text('INFORME DE ESTADÍSTICAS', M, 119, 9, AZUL, true)
  doc.text('Huella de carbono', M, 139, 25, AZUL, true)
  doc.y = 176
  doc.paragraph(modelo.organizacion, M, ANCHO, 12, 16, TINTA, true)
  doc.paragraph(
    `Generado el ${modelo.generado} · ${
      modelo.acceso === 'PARCIAL'
        ? 'Acceso parcial: solo incluye las sedes asignadas al usuario'
        : 'Acceso total a la organización'
    }`,
    M,
    ANCHO,
    8,
    12,
    GRIS,
  )
  doc.y += 14
  doc.table('Filtros aplicados', ['Filtro', 'Valor'], modelo.filtros, [130, ANCHO - 130])

  dibujarIndicadores(doc, modelo)

  // Gráficas (representación con los mismos valores) y tablas completas
  doc.nueva()
  doc.heading(
    '01 · RESULTADOS',
    'Emisiones de la consulta',
    'Evolución, alcances, fuentes, actividades operativas y categorías de emisión con los filtros aplicados.',
  )
  for (const grafica of modelo.graficas) dibujarGrafica(doc, grafica)
  for (const tabla of modelo.tablas) {
    if (!tabla.filas.length) continue
    doc.table(tabla.titulo, tabla.encabezados, tabla.filas, tabla.anchos)
  }

  doc.ensure(74)
  doc.rect(M, doc.y, ANCHO, 70, AZUL_CLARO)
  const yNota = doc.y
  doc.y += 12
  doc.paragraph(modelo.nota, M + 14, ANCHO - 28, 7.8, 11)
  doc.y = Math.max(doc.y, yNota + 70) + 10
  doc.finish()
  return ensamblarPdf(doc.paginas)
}
