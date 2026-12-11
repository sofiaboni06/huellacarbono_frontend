/**
 * Exportación a Excel (SpreadsheetML 2003, `.xls`) del informe de huella hídrica.
 *
 * Se genera sin dependencias externas: un libro XML que Excel, LibreOffice y
 * Google Sheets abren con hojas, estilos, totales y un gráfico de barras
 * construido con celdas de color.
 */
import type {
  BloqueHidrico,
  FilaHidrica,
  ModeloInformeHidrico,
} from '../pages/Calculos/informeHidrico'
import { nombreArchivoInformeHidrico } from '../pages/Calculos/informeHidrico'

export { nombreArchivoInformeHidrico }

interface Hoja {
  nombre: string
  columnas: number[]
  filas: string[]
}

function xml(texto: string | number): string {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function celdaTexto(valor: string | number | null | undefined, estilo = 'texto'): string {
  return `<Cell ss:StyleID="${estilo}"><Data ss:Type="String">${xml(valor ?? '—')}</Data></Cell>`
}

function celdaNumero(valor: number, estilo = 'numero'): string {
  return `<Cell ss:StyleID="${estilo}"><Data ss:Type="Number">${Number.isFinite(valor) ? valor : 0}</Data></Cell>`
}

function celdaVacia(estilo = 'texto'): string {
  return `<Cell ss:StyleID="${estilo}"/>`
}

function celdaMerge(
  valor: string | number | null | undefined,
  estilo: string,
  columnas: number,
): string {
  const across = Math.max(0, columnas - 1)
  return `<Cell ss:MergeAcross="${across}" ss:StyleID="${estilo}"><Data ss:Type="String">${xml(valor ?? '—')}</Data></Cell>`
}

function fila(celdas: string[], alto?: number): string {
  return `<Row${alto ? ` ss:Height="${alto}"` : ''}>${celdas.join('')}</Row>`
}

function crearHoja(nombre: string, columnas: number[]): Hoja {
  return { nombre, columnas, filas: [] }
}

function estiloBarra(id: string): string {
  if (id === 'verde') return 'barraVerde'
  if (id === 'azul') return 'barraAzul'
  if (id === 'gris') return 'barraGris'
  return 'barraProducto'
}

function agregarTabla(
  hoja: Hoja,
  titulo: string,
  filas: FilaHidrica[],
  columnas = 3,
): void {
  hoja.filas.push(fila([celdaMerge(titulo, 'seccion', columnas)], 22))
  if (!filas.length) {
    hoja.filas.push(fila([celdaMerge('No hay datos disponibles para esta sección.', 'nota', columnas)]))
    hoja.filas.push(fila([celdaVacia('texto')]))
    return
  }
  hoja.filas.push(
    fila(
      [
        celdaTexto('Concepto', 'encabezado'),
        celdaTexto('Valor', 'encabezado'),
        celdaTexto('Detalle', 'encabezado'),
      ].concat(columnas > 3 ? [celdaTexto('', 'encabezado')] : []),
    ),
  )
  for (const item of filas) {
    hoja.filas.push(
      fila([
        celdaTexto(item.concepto, 'texto'),
        celdaTexto(item.valor, 'valor'),
        celdaTexto(item.detalle, 'texto'),
      ]),
    )
  }
  hoja.filas.push(fila([celdaVacia('texto')]))
}

function hojaResumen(modelo: ModeloInformeHidrico): Hoja {
  const hoja = crearHoja('Resumen', [210, 170, 170, 170])
  hoja.filas.push(fila([celdaMerge('INFORME DE HUELLA HÍDRICA', 'titulo', 4)], 32))
  hoja.filas.push(
    fila([celdaMerge(`Documento generado el ${modelo.generado} · SIGECA`, 'subtitulo', 4)]),
  )
  hoja.filas.push(fila([celdaVacia('texto')]))

  hoja.filas.push(fila([celdaMerge('Identificación del cálculo', 'seccion', 4)], 22))
  for (const [campo, valor] of modelo.identificacion) {
    hoja.filas.push(
      fila([celdaTexto(campo, 'etiqueta'), celdaMerge(valor, 'texto', 3)]),
    )
  }
  hoja.filas.push(fila([celdaVacia('texto')]))

  hoja.filas.push(fila([celdaMerge('Resultados principales', 'seccion', 4)], 22))
  hoja.filas.push(
    fila([
      celdaTexto('Componente', 'encabezado'),
      celdaTexto('Volumen', 'encabezado'),
      celdaTexto('Participación', 'encabezado'),
      celdaTexto('Unidad', 'encabezado'),
    ]),
  )
  for (const componente of modelo.componentes) {
    hoja.filas.push(
      fila([
        celdaTexto(componente.etiqueta, 'texto'),
        celdaNumero(componente.valor, 'numero'),
        celdaNumero(componente.porcentaje ?? 0, 'porcentaje'),
        celdaTexto(modelo.unidad, 'texto'),
      ]),
    )
  }
  hoja.filas.push(fila([celdaVacia('texto')]))

  hoja.filas.push(fila([celdaMerge('Estado del resultado', 'seccion', 4)], 22))
  hoja.filas.push(fila([celdaTexto('Estado', 'etiqueta'), celdaMerge(modelo.estado.etiqueta, 'texto', 3)]))
  hoja.filas.push(fila([celdaMerge(modelo.estado.descripcion, 'nota', 4)]))
  for (const nota of modelo.notas) {
    hoja.filas.push(fila([celdaMerge(`· ${nota}`, 'nota', 4)]))
  }
  return hoja
}

function hojaGraficas(modelo: ModeloInformeHidrico): Hoja {
  const segmentos = 30
  const columnas = [180, 110, 80, ...Array.from({ length: segmentos }, () => 18)]
  const hoja = crearHoja('Gráficas', columnas)
  hoja.filas.push(fila([celdaMerge('GRÁFICO DE BARRAS · COMPOSICIÓN DE LA HUELLA', 'titulo', columnas.length)], 32))
  hoja.filas.push(
    fila([
      celdaMerge(
        'Cada celda de color representa una porción del total. La barra más larga corresponde al componente de mayor volumen.',
        'subtitulo',
        columnas.length,
      ),
    ]),
  )
  hoja.filas.push(fila([celdaVacia('texto')]))

  const maximo = Math.max(1, ...modelo.componentes.filter((c) => c.id !== 'total').map((c) => c.valor))
  const datos = modelo.componentes.filter((componente) => componente.id !== 'total')
  for (const componente of datos) {
    const llenas = Math.round((componente.valor / maximo) * segmentos)
    const celdas = [
      celdaTexto(componente.etiqueta, 'texto'),
      celdaNumero(componente.valor, 'numero'),
      celdaNumero(componente.porcentaje ?? 0, 'porcentaje'),
    ]
    for (let i = 0; i < segmentos; i += 1) {
      celdas.push(celdaVacia(i < llenas ? estiloBarra(componente.id) : 'barraVacia'))
    }
    hoja.filas.push(fila(celdas, 22))
  }

  hoja.filas.push(fila([celdaVacia('texto')]))
  hoja.filas.push(
    fila([
      celdaTexto('Huella total', 'total'),
      celdaNumero(modelo.total, 'numero'),
      celdaNumero(100, 'porcentaje'),
      ...Array.from({ length: segmentos }, (_, i) =>
        celdaVacia(i < segmentos ? 'barraTotal' : 'barraVacia'),
      ),
    ], 22),
  )
  return hoja
}

function hojaBloque(bloque: BloqueHidrico): Hoja {
  const hoja = crearHoja(bloque.titulo, [270, 160, 380])
  hoja.filas.push(fila([celdaMerge(bloque.titulo.toUpperCase(), 'titulo', 3)], 30))
  hoja.filas.push(fila([celdaMerge(bloque.descripcion, 'subtitulo', 3)]))
  hoja.filas.push(fila([celdaVacia('texto')]))
  agregarTabla(hoja, 'Detalle', bloque.filas)
  return hoja
}

function hojaDesglose(modelo: ModeloInformeHidrico): Hoja {
  const hoja = crearHoja('Desglose', [240, 150, 390])
  hoja.filas.push(fila([celdaMerge('DESGLOSE COMPLETO', 'titulo', 3)], 30))
  hoja.filas.push(
    fila([celdaMerge('Resultados por componente, actividad, fuente, producto y modalidad.', 'subtitulo', 3)]),
  )
  hoja.filas.push(fila([celdaVacia('texto')]))
  agregarTabla(hoja, 'Por componente', modelo.desglose.porComponente)
  agregarTabla(hoja, 'Por actividad', modelo.desglose.porActividad)
  agregarTabla(hoja, 'Por fuente de abastecimiento', modelo.desglose.porFuente)
  agregarTabla(hoja, 'Por producto', modelo.desglose.porProducto)
  agregarTabla(hoja, 'Resultados directos', modelo.desglose.directos)
  agregarTabla(hoja, 'Resultados indirectos', modelo.desglose.indirectos)
  return hoja
}

function hojaTrazabilidad(modelo: ModeloInformeHidrico): Hoja {
  const hoja = crearHoja('Trazabilidad', [110, 180, 300, 120, 120, 110, 180, 60, 170])
  hoja.filas.push(fila([celdaMerge('TRAZABILIDAD Y FÓRMULAS', 'titulo', 9)], 30))
  hoja.filas.push(
    fila([
      celdaMerge(
        'Fórmula aplicada, cantidad original y normalizada, parámetro, factor, fuente, año de referencia y versión metodológica.',
        'subtitulo',
        9,
      ),
    ]),
  )
  hoja.filas.push(fila([celdaVacia('texto')]))
  hoja.filas.push(
    fila([
      celdaTexto('Componente', 'encabezado'),
      celdaTexto('Concepto', 'encabezado'),
      celdaTexto('Fórmula', 'encabezado'),
      celdaTexto('Original', 'encabezado'),
      celdaTexto('Unidad', 'encabezado'),
      celdaTexto('Normalizado', 'encabezado'),
      celdaTexto('Factor', 'encabezado'),
      celdaTexto('Año', 'encabezado'),
      celdaTexto('Fuente / versión', 'encabezado'),
    ]),
  )
  if (!modelo.trazabilidad.length) {
    hoja.filas.push(fila([celdaMerge('No hay trazabilidad disponible para este cálculo.', 'nota', 9)]))
  }
  for (const linea of modelo.trazabilidad) {
    hoja.filas.push(
      fila([
        celdaTexto(linea.componente, 'texto'),
        celdaTexto(linea.concepto, 'texto'),
        celdaTexto(linea.formula, 'texto'),
        celdaTexto(linea.cantidadOriginal, 'texto'),
        celdaTexto(linea.unidadOriginal, 'texto'),
        celdaTexto(linea.cantidadNormalizada, 'texto'),
        celdaTexto(linea.factor, 'texto'),
        celdaTexto(linea.anioReferencia, 'texto'),
        celdaTexto(`${linea.fuente} · ${linea.versionMetodologica}`, 'texto'),
      ]),
    )
  }
  return hoja
}

function hojaMetodologia(modelo: ModeloInformeHidrico): Hoja {
  const hoja = crearHoja('Metodología', [180, 330, 270])
  hoja.filas.push(fila([celdaMerge('METODOLOGÍA APLICADA', 'titulo', 3)], 30))
  hoja.filas.push(fila([celdaMerge(modelo.versionMetodologica, 'subtitulo', 3)]))
  hoja.filas.push(fila([celdaVacia('texto')]))
  hoja.filas.push(
    fila([
      celdaTexto('Componente', 'encabezado'),
      celdaTexto('Fórmula', 'encabezado'),
      celdaTexto('Fuente', 'encabezado'),
    ]),
  )
  for (const referencia of modelo.referencias) {
    hoja.filas.push(
      fila([
        celdaTexto(referencia.titulo, 'texto'),
        celdaTexto(referencia.formula, 'texto'),
        celdaTexto(referencia.fuente, 'texto'),
      ]),
    )
  }
  hoja.filas.push(fila([celdaVacia('texto')]))
  hoja.filas.push(
    fila([
      celdaMerge(
        `Motor: ${modelo.motor} · Fecha del cálculo: ${modelo.fechaCalculo} · Documento generado el ${modelo.generado}.`,
        'nota',
        3,
      ),
    ]),
  )
  if (modelo.notas.length) {
    hoja.filas.push(fila([celdaMerge('Observaciones y datos pendientes', 'seccion', 3)], 22))
    for (const nota of modelo.notas) {
      hoja.filas.push(fila([celdaMerge(`· ${nota}`, 'nota', 3)]))
    }
  }
  return hoja
}

function nombreHojaUnico(base: string, usados: Set<string>): string {
  const limpio = base.replace(/[\\/?*[\]:]/g, '').trim() || 'Hoja'
  let nombre = limpio.slice(0, 31)
  let sufijo = 2
  while (usados.has(nombre)) {
    const marca = ` (${sufijo})`
    nombre = `${limpio.slice(0, 31 - marca.length)}${marca}`
    sufijo += 1
  }
  usados.add(nombre)
  return nombre
}

const ESTILOS = `
<Style ss:ID="Default" ss:Name="Normal">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F2740"/>
</Style>
<Style ss:ID="titulo">
  <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="16" ss:Bold="1" ss:Color="#FFFFFF"/>
  <Interior ss:Color="#0E7490" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="subtitulo">
  <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Italic="1" ss:Color="#0E7490"/>
  <Interior ss:Color="#E0F2FE" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="seccion">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#0F2740"/>
  <Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#94A3B8"/>
  </Borders>
</Style>
<Style ss:ID="encabezado">
  <Alignment ss:Vertical="Center" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/>
  <Interior ss:Color="#4B9FC0" ss:Pattern="Solid"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#2C7A96"/>
  </Borders>
</Style>
<Style ss:ID="texto">
  <Alignment ss:Vertical="Top" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F2740"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
  </Borders>
</Style>
<Style ss:ID="valor">
  <Alignment ss:Vertical="Top" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0E7490"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
  </Borders>
</Style>
<Style ss:ID="etiqueta">
  <Alignment ss:Vertical="Top" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0F2740"/>
  <Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
  </Borders>
</Style>
<Style ss:ID="numero">
  <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F2740"/>
  <NumberFormat ss:Format="#,##0.0000"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
  </Borders>
</Style>
<Style ss:ID="porcentaje">
  <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0E7490"/>
  <NumberFormat ss:Format="0.00&quot;%&quot;"/>
  <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>
  </Borders>
</Style>
<Style ss:ID="nota">
  <Alignment ss:Vertical="Top" ss:WrapText="1"/>
  <Font ss:FontName="Calibri" ss:Size="9" ss:Italic="1" ss:Color="#547889"/>
</Style>
<Style ss:ID="verde">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#15803D"/>
  <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="azul">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#1D4ED8"/>
  <Interior ss:Color="#DBEAFE" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="gris">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#475569"/>
  <Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="producto">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0E7490"/>
  <Interior ss:Color="#CFFAFE" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="total">
  <Alignment ss:Vertical="Center"/>
  <Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#0F2740"/>
  <Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/>
</Style>
<Style ss:ID="barraVerde"><Interior ss:Color="#16A34A" ss:Pattern="Solid"/></Style>
<Style ss:ID="barraAzul"><Interior ss:Color="#2563EB" ss:Pattern="Solid"/></Style>
<Style ss:ID="barraGris"><Interior ss:Color="#64748B" ss:Pattern="Solid"/></Style>
<Style ss:ID="barraProducto"><Interior ss:Color="#0891B2" ss:Pattern="Solid"/></Style>
<Style ss:ID="barraTotal"><Interior ss:Color="#0E7490" ss:Pattern="Solid"/></Style>
<Style ss:ID="barraVacia"><Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/></Style>
`

function hojaXml(hoja: Hoja): string {
  const columnas = hoja.columnas
    .map((ancho) => `<Column ss:Width="${ancho}"/>`)
    .join('')
  return `<Worksheet ss:Name="${xml(hoja.nombre)}">
  <Table ss:DefaultRowHeight="16">
    ${columnas}
    ${hoja.filas.join('\n    ')}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
    <PageSetup>
      <Layout x:Orientation="Landscape"/>
      <Header x:Margin="0.3"/>
      <Footer x:Margin="0.3"/>
      <PageMargins x:Bottom="0.4" x:Left="0.4" x:Right="0.4" x:Top="0.4"/>
    </PageSetup>
    <FitToPage/>
    <Print>
      <ValidPrinterInfo/>
      <PaperSizeIndex>9</PaperSizeIndex>
      <Scale>75</Scale>
    </Print>
  </WorksheetOptions>
</Worksheet>`
}

/** Genera el libro `.xls` con las secciones seleccionadas. */
export function crearExcelHidrico(modelo: ModeloInformeHidrico): Blob {
  const hojas: Hoja[] = [hojaResumen(modelo)]
  if (modelo.opciones.incluirGraficas) hojas.push(hojaGraficas(modelo))

  for (const bloque of modelo.bloques) {
    if (bloque.id === 'resumen') continue
    hojas.push(hojaBloque(bloque))
  }
  if (modelo.secciones.includes('desglose')) hojas.push(hojaDesglose(modelo))
  if (modelo.secciones.includes('trazabilidad') && modelo.opciones.incluirFormulas) {
    hojas.push(hojaTrazabilidad(modelo))
  }
  if (modelo.secciones.includes('metodologia')) hojas.push(hojaMetodologia(modelo))

  const usados = new Set<string>()
  const worksheets = hojas
    .map((hoja) => {
      hoja.nombre = nombreHojaUnico(hoja.nombre, usados)
      return hojaXml(hoja)
    })
    .join('\n')

  const documento = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
  <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
    <Title>Informe de Huella Hídrica</Title>
    <Author>SIGECA</Author>
    <Created>${new Date().toISOString()}</Created>
  </DocumentProperties>
  <Styles>${ESTILOS}</Styles>
  ${worksheets}
</Workbook>`

  return new Blob([`\ufeff${documento}`], {
    type: 'application/vnd.ms-excel;charset=utf-8',
  })
}
