/**
 * Informe PDF de huella hídrica.
 *
 * Reutiliza el ensamblador y el diseño de `generarPdf.ts` (misma portada, logos,
 * encabezados y tablas) para que el documento mantenga la identidad visual de la
 * plataforma. Incluye gráficos de barras y tablas de trazabilidad.
 */
import {
  AZUL,
  AZUL_CLARO,
  M,
  Paginas,
  TINTA,
  W,
  ensamblarPdf,
} from './generarPdf'
import type {
  BloqueHidrico,
  FilaHidrica,
  ModeloInformeHidrico,
} from '../pages/Calculos/informeHidrico'
import { nombreArchivoInformeHidrico } from '../pages/Calculos/informeHidrico'

const ANCHO_UTIL = W - 2 * M
const GRIS_TEXTO = '#547889'

export { nombreArchivoInformeHidrico }

function fmt(valor: number): string {
  return valor.toLocaleString('es-CO', { maximumFractionDigits: 2 })
}

function porcentajeTexto(valor: number | null): string {
  return valor == null ? '—' : `${fmt(valor)}%`
}

/** Gráfico de barras verticales con los componentes de la huella. */
function dibujarBarrasComponentes(doc: Paginas, modelo: ModeloInformeHidrico) {
  const datos = modelo.componentes.filter((componente) => componente.id !== 'total')
  const top = doc.y + 10
  const izquierda = M + 38
  const ancho = ANCHO_UTIL - 54
  const alto = 124
  const maximo = Math.max(1, ...datos.map((componente) => componente.valor))

  for (let i = 0; i <= 4; i += 1) {
    const y = top + alto - (alto * i) / 4
    doc.line(izquierda, y, izquierda + ancho, y, '#dbe7f0')
    doc.text(fmt((maximo * i) / 4), M + 4, y - 4, 6.5, GRIS_TEXTO)
  }

  const franja = ancho / Math.max(1, datos.length)
  datos.forEach((componente, indice) => {
    const altura = (componente.valor / maximo) * alto
    const x = izquierda + indice * franja + franja * 0.25
    doc.bar(x, top + alto - altura, franja * 0.5, altura, componente.color)
    doc.text(fmt(componente.valor), x, top + alto - altura - 12, 7, TINTA, true)
    const nombre = componente.etiqueta.replace('Huella ', '')
    doc.text(nombre, x - 6, top + alto + 8, 6.6, GRIS_TEXTO)
    doc.text(porcentajeTexto(componente.porcentaje), x - 2, top + alto + 20, 6.6, GRIS_TEXTO, true)
  })

  doc.y = top + alto + 42
  doc.paragraph(
    `Huella total: ${fmt(modelo.total)} ${modelo.unidad}. La barra de cada componente muestra su aporte absoluto; el porcentaje corresponde a la participación sobre la huella total.`,
    M,
    ANCHO_UTIL,
    7.6,
    10,
    GRIS_TEXTO,
  )
  doc.y += 6
}

/** Tarjetas con los indicadores principales del cálculo. */
function dibujarIndicadores(doc: Paginas, modelo: ModeloInformeHidrico) {
  const componentes = modelo.componentes
  const ancho = (ANCHO_UTIL - 16) / 3
  doc.text('Indicadores principales', M, doc.y, 14, AZUL, true)
  doc.y += 20

  componentes.forEach((componente, indice) => {
    if (indice > 0 && indice % 3 === 0) {
      doc.y += 76
      doc.ensure(76)
    }
    const columna = indice % 3
    const x = M + columna * (ancho + 8)
    doc.rect(x, doc.y, ancho, 66, AZUL_CLARO)
    doc.rect(x, doc.y, 4, 66, componente.color)
    doc.text(fmt(componente.valor), x + 12, doc.y + 11, 14, componente.color, true)
    doc.paragraph(
      `${componente.etiqueta} · ${modelo.unidad}`,
      x + 12,
      ancho - 22,
      7.2,
      9,
      GRIS_TEXTO,
    )
    doc.text(porcentajeTexto(componente.porcentaje), x + ancho - 46, doc.y + 47, 7, GRIS_TEXTO, true)
  })
  doc.y += 86
}

function tablaSimple(
  doc: Paginas,
  titulo: string,
  filas: FilaHidrica[],
  descripcion?: string,
) {
  doc.ensure(64)
  doc.text(titulo, M, doc.y, 13.5, AZUL, true)
  doc.y += 18
  if (descripcion) {
    doc.paragraph(descripcion, M, ANCHO_UTIL, 8, 10.5, GRIS_TEXTO)
    doc.y += 5
  }
  if (!filas.length) {
    doc.rect(M, doc.y, ANCHO_UTIL, 34, AZUL_CLARO)
    doc.text('No hay datos disponibles para esta sección.', M + 12, doc.y + 12, 8, GRIS_TEXTO)
    doc.y += 44
    return
  }
  doc.table(
    '',
    ['Concepto', 'Valor', 'Detalle'],
    filas.map((fila) => [fila.concepto, fila.valor, fila.detalle]),
    [170, 100, 225],
  )
}

function dibujarBloque(doc: Paginas, bloque: BloqueHidrico) {
  tablaSimple(doc, bloque.titulo, bloque.filas, bloque.descripcion)
}

function dibujarDesglose(doc: Paginas, modelo: ModeloInformeHidrico) {
  doc.nueva()
  doc.heading(
    '03 · DESGLOSE COMPLETO',
    'Resultados por dimensión',
    'Cruces por componente, actividad, fuente de abastecimiento, producto y modalidad directa o indirecta.',
  )
  tablaSimple(doc, 'Por componente', modelo.desglose.porComponente)
  tablaSimple(doc, 'Por actividad', modelo.desglose.porActividad)
  tablaSimple(
    doc,
    'Por fuente de abastecimiento',
    modelo.desglose.porFuente,
    'Volumen neto de cada fuente: captación menos retorno.',
  )
  tablaSimple(doc, 'Por producto', modelo.desglose.porProducto)
  tablaSimple(doc, 'Resultados directos', modelo.desglose.directos)
  tablaSimple(doc, 'Resultados indirectos', modelo.desglose.indirectos)
}

function dibujarTrazabilidad(doc: Paginas, modelo: ModeloInformeHidrico) {
  doc.nueva()
  doc.heading(
    '04 · TRAZABILIDAD',
    'Fórmulas y factores aplicados',
    'Cada línea del motor con su fórmula, cantidad original, cantidad normalizada, parámetro, factor, fuente y versión metodológica.',
  )
  if (!modelo.trazabilidad.length) {
    doc.rect(M, doc.y, ANCHO_UTIL, 42, AZUL_CLARO)
    doc.text('No hay trazabilidad disponible para este cálculo.', M + 12, doc.y + 15, 8, GRIS_TEXTO)
    doc.y += 52
    return
  }
  doc.table(
    'Detalle por registro calculado',
    ['Componente', 'Concepto', 'Fórmula', 'Original', 'Normalizado', 'Factor', 'Fuente', 'Año', 'Versión'],
    modelo.trazabilidad.map((linea) => [
      linea.componente,
      linea.concepto,
      linea.formula,
      `${linea.cantidadOriginal} ${linea.unidadOriginal}`,
      linea.cantidadNormalizada,
      linea.factor,
      linea.fuente,
      linea.anioReferencia,
      linea.versionMetodologica,
    ]),
    [44, 70, 92, 50, 54, 44, 68, 26, 47],
  )
}

function dibujarMetodologia(doc: Paginas, modelo: ModeloInformeHidrico) {
  doc.nueva()
  doc.heading(
    '05 · METODOLOGÍA',
    'Fórmulas y fuentes de referencia',
    'Fórmulas reportadas por el motor para este cálculo, junto con la versión metodológica vigente.',
  )
  doc.table(
    'Fórmulas aplicadas',
    ['Componente', 'Fórmula', 'Fuente'],
    modelo.referencias.map((referencia) => [
      referencia.titulo,
      referencia.formula,
      referencia.fuente,
    ]),
    [125, 210, 160],
  )
  doc.paragraph(
    `Metodología: ${modelo.versionMetodologica}. Motor de cálculo: ${modelo.motor}. Fecha del cálculo: ${modelo.fechaCalculo}. Documento generado el ${modelo.generado}.`,
    M,
    ANCHO_UTIL,
    8,
    11,
    GRIS_TEXTO,
  )
  doc.y += 12

  if (modelo.notas.length) {
    doc.text('Observaciones y datos pendientes', M, doc.y, 13, AZUL, true)
    doc.y += 18
    for (const nota of modelo.notas) {
      doc.ensure(24)
      doc.circle(M + 3, doc.y + 3, 2.2, '#f59e0b')
      doc.paragraph(nota, M + 14, ANCHO_UTIL - 14, 8, 11)
      doc.y += 3
    }
  }

  if (modelo.opciones.incluirGraficas) {
    doc.ensure(120)
    doc.text('Composición de la huella', M, doc.y, 13, AZUL, true)
    doc.y += 18
    const total = Math.max(1, modelo.total)
    modelo.componentes
      .filter((componente) => componente.id !== 'total')
      .forEach((componente) => {
        doc.ensure(22)
        doc.text(componente.etiqueta, M, doc.y, 8, TINTA, true)
        const x = M + 130
        const ancho = ANCHO_UTIL - 190
        const lleno = Math.min(ancho, (componente.valor / total) * ancho)
        doc.rect(x, doc.y - 1, ancho, 9, '#e2e8f0')
        doc.rect(x, doc.y - 1, lleno, 9, componente.color)
        doc.text(
          `${fmt(componente.valor)} ${modelo.unidad} · ${porcentajeTexto(componente.porcentaje)}`,
          W - M - 150,
          doc.y - 2,
          7,
          GRIS_TEXTO,
        )
        doc.y += 18
      })
  }
}

function construirPaginas(modelo: ModeloInformeHidrico): string[] {
  const doc = new Paginas()

  // Portada institucional
  doc.text('INFORME DE HUELLA HÍDRICA', M, 119, 9, AZUL, true)
  doc.text('Resultados del cálculo', M, 139, 25, AZUL, true)
  doc.text('hídrico organizacional', M, 168, 25, AZUL, true)
  doc.paragraph(
    `${modelo.organizacion} · Periodo: ${modelo.periodo} · Sede: ${modelo.sede}`,
    M,
    ANCHO_UTIL,
    8.5,
    12,
    GRIS_TEXTO,
  )
  doc.y = 247
  doc.rect(M, doc.y, ANCHO_UTIL, 121, AZUL)
  doc.text(fmt(modelo.total), M + 20, doc.y + 22, 24, '#ffffff', true)
  doc.text(`${modelo.unidad} · HUELLA HÍDRICA TOTAL`, M + 21, doc.y + 55, 8, '#ffffff', true)
  doc.text(`Estado: ${modelo.estado.etiqueta}`, M + 21, doc.y + 82, 8.5, '#ffffff')
  doc.text('ORGANIZACIÓN', M + 245, doc.y + 22, 7.5, '#ffffff', true)
  doc.paragraph(modelo.organizacion, M + 245, 230, 8, 10, '#ffffff')
  doc.text('PERIODO', M + 245, doc.y + 48, 7.5, '#ffffff', true)
  doc.paragraph(`${modelo.periodo} · ${modelo.sede}`, M + 245, 230, 8, 10, '#ffffff')
  doc.text('METODOLOGÍA', M + 245, doc.y + 74, 7.5, '#ffffff', true)
  doc.paragraph(modelo.versionMetodologica, M + 245, 230, 8, 10, '#ffffff')
  doc.y += 146

  doc.table(
    'Identificación del cálculo',
    ['Campo', 'Información', 'Campo', 'Información'],
    [
      ['Organización', modelo.organizacion, 'Sede', modelo.sede],
      ['Periodo', modelo.periodo, 'Actividad', modelo.actividad],
      ['Metodología', modelo.versionMetodologica, 'Motor', modelo.motor],
      ['Fecha del cálculo', modelo.fechaCalculo, 'Estado', modelo.estado.etiqueta],
    ],
    [82, 168, 70, 175],
  )

  doc.rect(M, doc.y, ANCHO_UTIL, 74, AZUL_CLARO)
  doc.paragraph(
    'Este informe presenta los resultados de huella hídrica calculados para la organización y el periodo indicados. Las secciones incluidas, los gráficos y la trazabilidad corresponden a las opciones seleccionadas al momento de exportar.',
    M + 14,
    ANCHO_UTIL - 28,
    8.5,
    12,
    TINTA,
  )
  doc.y += 90

  // Resumen general
  doc.nueva()
  doc.heading(
    '01 · RESUMEN GENERAL',
    'Distribución de la huella hídrica',
    `Contribución de cada componente al total calculado para ${modelo.periodo}.`,
  )
  if (modelo.opciones.incluirGraficas) {
    dibujarBarrasComponentes(doc, modelo)
  }
  dibujarIndicadores(doc, modelo)

  doc.text('Composición de la huella', M, doc.y, 14, AZUL, true)
  doc.y += 20
  doc.table(
    '',
    ['Componente', 'Volumen', 'Participación'],
    modelo.componentes.map((componente) => [
      componente.etiqueta,
      `${fmt(componente.valor)} ${modelo.unidad}`,
      porcentajeTexto(componente.porcentaje),
    ]),
    [210, 160, 125],
  )

  doc.text('Estado del resultado', M, doc.y, 14, AZUL, true)
  doc.y += 19
  doc.paragraph(modelo.estado.descripcion, M, ANCHO_UTIL, 8.5, 11.5, GRIS_TEXTO)
  doc.y += 4
  if (modelo.notas.length) {
    for (const nota of modelo.notas.slice(0, 6)) {
      doc.paragraph(`· ${nota}`, M, ANCHO_UTIL, 7.6, 10, GRIS_TEXTO)
    }
  }

  // Bloques simples (verde, azul, gris, productos, consumo, etc.)
  for (const bloque of modelo.bloques) {
    const necesitaPagina = doc.y > 600
    if (necesitaPagina) doc.nueva()
    dibujarBloque(doc, bloque)
  }

  if (modelo.secciones.includes('desglose')) dibujarDesglose(doc, modelo)
  if (modelo.secciones.includes('trazabilidad') && modelo.opciones.incluirFormulas) {
    dibujarTrazabilidad(doc, modelo)
  }
  if (modelo.secciones.includes('metodologia')) dibujarMetodologia(doc, modelo)

  doc.finish()
  return doc.paginas
}

/** Genera el PDF multipágina de huella hídrica. */
export async function crearPdfHidrico(modelo: ModeloInformeHidrico): Promise<Blob> {
  return ensamblarPdf(construirPaginas(modelo))
}
