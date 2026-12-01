/**
 * Contenido del PDF de Estadísticas.
 *
 * Se arma a partir de la MISMA respuesta de `/calculos-carbono/estadisticas` que
 * está en pantalla (KPI, gráficas y tabla), con los filtros que la produjeron.
 * No consulta nada: no puede incluir otra sede, otro periodo ni otro cálculo que
 * los que el backend ya devolvió para ese usuario y esos filtros.
 *
 * Sin dependencias de React ni del navegador: lo prueban `node --test`.
 */
import type {
  EstadisticasCarbono,
  FiltrosEstadisticas,
  OpcionesEstadisticas,
  TipoAcceso,
} from '../../services/estadisticasCarbonoService.ts'
import {
  aNumeroGrafica,
  colorAlcanceHex,
  etiquetaAlcance,
  etiquetaEstadoPeriodo,
  formatoDecimal,
  formatoFechaHora,
  formatoPorcentaje,
  formatoToneladas,
  formatoVariacion,
  SIN_DATO,
} from './estadisticasFormato.ts'

export interface TablaInforme {
  titulo: string
  encabezados: string[]
  /** Anchos en puntos PDF; suman el ancho útil de la página (495). */
  anchos: number[]
  filas: string[][]
}

export interface BarraInforme {
  etiqueta: string
  /** Valor para dibujar; `null` = sin dato (no se dibuja barra, nunca 0). */
  valor: number | null
  texto: string
  color: string
}

export interface GraficaInforme {
  titulo: string
  descripcion: string
  barras: BarraInforme[]
}

export interface IndicadorInforme {
  titulo: string
  valor: string
  detalle: string
}

export interface ModeloInformeEstadisticas {
  organizacion: string
  generado: string
  acceso: TipoAcceso
  filtros: [string, string][]
  indicadores: IndicadorInforme[]
  totalExacto: string
  graficas: GraficaInforme[]
  tablas: TablaInforme[]
  nota: string
}

const COLOR_EVOLUCION = '#00c9d8' // --hv-turquesa, el mismo de la gráfica de evolución

export const MENSAJE_SIN_RESULTADOS_PDF = 'No hay resultados para descargar con los filtros seleccionados.'

/** Hay algo que descargar: líneas de resultado y total no nulo con los filtros actuales. */
export function tieneResultados(datos: EstadisticasCarbono): boolean {
  return datos.indicadores.lineasResultado > 0 && datos.indicadores.totalTCo2e !== null
}

type Nombrado = { id: number; nombre: string }

/** Nombres de los ids elegidos: primero desde las opciones, luego desde la respuesta. */
function nombres(ids: readonly number[], ...fuentes: readonly Nombrado[][]): string {
  return ids
    .map((id) => {
      for (const lista of fuentes) {
        const encontrado = lista.find((item) => item.id === id)
        if (encontrado) return encontrado.nombre
      }
      return `#${id}`
    })
    .join(', ')
}

function texto(valor: string | null | undefined): string {
  return valor && valor.trim() ? valor : SIN_DATO
}

function kg(valor: string | null): string {
  return valor === null ? SIN_DATO : `${formatoDecimal(valor)} kg CO₂e`
}

/** Construye el informe, o `null` si los filtros no devuelven resultados (no hay nada que descargar). */
export function construirInformeEstadisticas(
  datos: EstadisticasCarbono,
  opciones: OpcionesEstadisticas,
  filtros: FiltrosEstadisticas,
  generado: Date = new Date(),
): ModeloInformeEstadisticas | null {
  if (!tieneResultados(datos)) return null
  const { indicadores } = datos

  // ----------------------------- Filtros aplicados -----------------------------
  const sedesVisibles = opciones.sedes.map((sede) => sede.nombre).join(', ')
  const sede =
    filtros.sedeId !== null
      ? nombres([filtros.sedeId], opciones.sedes)
      : datos.acceso.tipo === 'PARCIAL'
        ? `Todas las sedes asignadas al usuario: ${sedesVisibles}`
        : `Todas las sedes: ${sedesVisibles}`
  const periodosConsultados = datos.evolucion.map((punto) => punto.periodo).join(', ')
  const periodos = filtros.periodoIds.length
    ? periodosConsultados
    : `Todos (${datos.evolucion.length}): ${periodosConsultados}`

  const alcancesConocidos: Nombrado[] = [
    ...opciones.alcances,
    ...datos.porAlcance.map((alcance) => ({ id: alcance.alcanceId, nombre: alcance.nombre })),
  ]
  const fuentesConocidas: Nombrado[] = [
    ...opciones.fuentes,
    ...datos.porFuente.map((fuente) => ({ id: fuente.fuenteId, nombre: fuente.nombre })),
  ]
  const actividadesConocidas: Nombrado[] = opciones.actividadesOperativas.map((actividad) => ({
    id: actividad.id,
    nombre: [actividad.nombre, actividad.proceso, actividad.sede].filter(Boolean).join(' · '),
  }))
  const categoriasConocidas: Nombrado[] = opciones.categoriasEmision.map((categoria) => ({
    id: categoria.id,
    nombre: [categoria.codigo, categoria.nombre].filter(Boolean).join(' '),
  }))

  const filtrosAplicados: [string, string][] = [
    ['Organización', datos.organizacion.nombre],
    [
      'Acceso',
      datos.acceso.tipo === 'PARCIAL'
        ? 'Parcial: solo las sedes asignadas al usuario'
        : 'Total: todas las sedes de la organización',
    ],
    ['Sede', sede],
    ['Periodos', periodos],
    ['Alcance', filtros.alcanceIds.length ? nombres(filtros.alcanceIds, alcancesConocidos) : 'Todos los alcances'],
    [
      'Fuente de emisión',
      filtros.fuenteIds.length ? nombres(filtros.fuenteIds, fuentesConocidas) : 'Todas las fuentes',
    ],
    [
      'Actividad operativa',
      filtros.actividadOperativaIds.length
        ? nombres(filtros.actividadOperativaIds, actividadesConocidas)
        : 'Todas las actividades',
    ],
    [
      'Categoría de emisión',
      filtros.categoriaEmisionIds.length
        ? nombres(filtros.categoriaEmisionIds, categoriasConocidas)
        : 'Todas las categorías',
    ],
  ]

  // ------------------------- Indicadores (mismos KPI) -------------------------
  const principal = datos.porAlcance.reduce<EstadisticasCarbono['porAlcance'][number] | null>(
    (mayor, alcance) => (!mayor || alcance.porcentaje > mayor.porcentaje ? alcance : mayor),
    null,
  )
  const variacion = indicadores.variacionUltimoPeriodoPct
  const listaIndicadores: IndicadorInforme[] = [
    {
      titulo: 'Emisiones totales',
      valor: formatoToneladas(indicadores.totalTCo2e),
      detalle: `${formatoDecimal(indicadores.totalKgCo2e)} ${datos.unidad.base}`,
    },
    {
      titulo: 'Periodos con resultados',
      valor: `${indicadores.periodosConResultados} de ${indicadores.periodosConsultados}`,
      detalle: `${indicadores.periodosSinCalculo} sin cálculo · ${indicadores.periodosSinResultados} sin resultados con los filtros`,
    },
    {
      titulo: 'Variación del último periodo',
      valor: formatoVariacion(variacion),
      detalle:
        variacion === null
          ? 'Se necesitan dos periodos con resultados'
          : 'Frente al periodo anterior con resultados',
    },
    {
      titulo: 'Alcance de mayor aporte',
      valor: principal ? etiquetaAlcance(principal) : SIN_DATO,
      detalle: principal
        ? `${formatoPorcentaje(principal.porcentaje)} · ${formatoToneladas(principal.tCo2e)}`
        : 'Sin resultados por alcance',
    },
  ]
  if (indicadores.intensidad) {
    listaIndicadores.push({
      titulo: 'Intensidad de emisiones',
      valor: formatoDecimal(indicadores.intensidad.valor, 4),
      detalle: indicadores.intensidad.unidad,
    })
  }

  // ------------------- Representación de las gráficas -------------------------
  const graficas: GraficaInforme[] = [
    {
      titulo: 'Evolución de emisiones',
      descripcion: 't CO₂e del cálculo vigente de cada periodo consultado.',
      barras: datos.evolucion.map((punto) => ({
        etiqueta: punto.periodo,
        valor: aNumeroGrafica(punto.tCo2e),
        texto: punto.tCo2e === null ? etiquetaEstadoPeriodo(punto.estado) : formatoToneladas(punto.tCo2e),
        color: COLOR_EVOLUCION,
      })),
    },
    {
      titulo: 'Distribución por alcances',
      descripcion: 'Participación de cada alcance en el total filtrado.',
      barras: datos.porAlcance.map((alcance) => ({
        etiqueta: etiquetaAlcance(alcance),
        valor: aNumeroGrafica(alcance.tCo2e),
        texto: `${formatoToneladas(alcance.tCo2e)} · ${formatoPorcentaje(alcance.porcentaje)}`,
        color: colorAlcanceHex(alcance),
      })),
    },
  ]

  // -------------------------------- Tablas -----------------------------------
  const alcancesColumnas = datos.porAlcance
  const anchoAlcance = alcancesColumnas.length ? Math.floor(285 / alcancesColumnas.length) : 0
  const tablas: TablaInforme[] = [
    {
      titulo: 'Evolución por periodo',
      encabezados: ['Periodo', 'Estado', 't CO₂e', 'kg CO₂e', 'Cálculo'],
      anchos: [120, 120, 85, 110, 60],
      filas: datos.evolucion.map((punto) => [
        punto.periodo,
        etiquetaEstadoPeriodo(punto.estado),
        formatoToneladas(punto.tCo2e),
        kg(punto.kgCo2e),
        punto.calculoId === null ? SIN_DATO : `#${punto.calculoId}`,
      ]),
    },
  ]
  if (alcancesColumnas.length) {
    tablas.push({
      titulo: 'Alcances por periodo (t CO₂e)',
      encabezados: ['Periodo', ...alcancesColumnas.map((alcance) => etiquetaAlcance(alcance)), 'Total'],
      anchos: [120, ...alcancesColumnas.map(() => anchoAlcance), 495 - 120 - anchoAlcance * alcancesColumnas.length],
      filas: datos.evolucion.map((punto) => [
        punto.periodo,
        ...alcancesColumnas.map((alcance) =>
          formatoDecimal(punto.alcances.find((item) => item.alcanceId === alcance.alcanceId)?.tCo2e ?? null),
        ),
        formatoDecimal(punto.tCo2e),
      ]),
    })
  }
  tablas.push(
    {
      titulo: 'Emisiones por alcance',
      encabezados: ['Alcance', 't CO₂e', 'kg CO₂e', 'Participación', 'Líneas'],
      anchos: [150, 90, 110, 85, 60],
      filas: datos.porAlcance.map((alcance) => [
        etiquetaAlcance(alcance),
        formatoToneladas(alcance.tCo2e),
        kg(alcance.kgCo2e),
        formatoPorcentaje(alcance.porcentaje),
        String(alcance.lineas),
      ]),
    },
    {
      titulo: 'Emisiones por fuente',
      encabezados: ['Fuente de emisión', 'Categoría de la fuente', 't CO₂e', 'Participación'],
      anchos: [185, 130, 95, 85],
      filas: datos.porFuente.map((fuente) => [
        fuente.nombre,
        texto(fuente.categoria),
        formatoToneladas(fuente.tCo2e),
        formatoPorcentaje(fuente.porcentaje),
      ]),
    },
    {
      titulo: 'Emisiones por actividad operativa',
      encabezados: ['Actividad operativa', 'Proceso', 'Sede', 't CO₂e', 'Participación'],
      anchos: [140, 105, 90, 85, 75],
      filas: datos.porActividadOperativa.map((actividad) => [
        actividad.nombre,
        texto(actividad.proceso),
        texto(actividad.sede),
        formatoToneladas(actividad.tCo2e),
        formatoPorcentaje(actividad.porcentaje),
      ]),
    },
    {
      titulo: 'Emisiones por categoría de emisión',
      encabezados: ['Categoría de emisión (catálogo GEI)', 't CO₂e', 'Participación'],
      anchos: [270, 120, 105],
      filas: datos.porCategoriaEmision.map((categoria) => [
        [categoria.codigo, categoria.nombre].filter(Boolean).join(' '),
        formatoToneladas(categoria.tCo2e),
        formatoPorcentaje(categoria.porcentaje),
      ]),
    },
    {
      titulo: 'Resultados detallados',
      encabezados: ['Periodo', 'Sede', 'Alcance', 'Fuente', 'Actividad operativa', 'Categoría', 't CO₂e', 'Cálculo'],
      anchos: [58, 55, 52, 72, 78, 78, 57, 45],
      filas: datos.tabla.map((fila) => [
        fila.periodo,
        texto(fila.sede),
        fila.alcance,
        fila.fuente,
        [fila.actividadOperativa, fila.proceso].filter(Boolean).join(' · ') || SIN_DATO,
        texto(fila.categoriaEmision),
        formatoDecimal(fila.tCo2e, 4),
        `#${fila.calculoId}`,
      ]),
    },
    {
      titulo: 'Trazabilidad de los cálculos usados',
      encabezados: ['Periodo', 'Cálculo', 'Fecha del cálculo', 'Metodología y versión', 'Motor'],
      anchos: [95, 60, 110, 170, 60],
      filas: datos.trazabilidad.map((traza) => [
        traza.periodo,
        `#${traza.calculoId}`,
        formatoFechaHora(traza.fechaCalculo),
        `${traza.metodologia ?? 'Metodología sin nombre'}${traza.numeroVersion ? ` · versión ${traza.numeroVersion}` : ''}`,
        texto(traza.versionMotor),
      ]),
    },
  )

  return {
    organizacion: datos.organizacion.nombre,
    generado: formatoFechaHora(generado.toISOString()),
    acceso: datos.acceso.tipo,
    filtros: filtrosAplicados,
    indicadores: listaIndicadores,
    totalExacto: `${indicadores.totalKgCo2e} ${datos.unidad.base} = ${indicadores.totalTCo2e} t CO₂e`,
    graficas,
    tablas,
    nota:
      'Este informe reproduce la consulta mostrada en pantalla con los mismos filtros. ' +
      'Los valores provienen de resultado_carbono.valor_co2e del cálculo vigente de cada periodo ' +
      '(el más reciente); las ejecuciones anteriores no se suman. Un valor «—» indica que no hay ' +
      'cálculo o resultados para ese caso; no equivale a cero.',
  }
}

/** Nombre de archivo sin caracteres problemáticos: estadisticas-<organización>-<aaaa-mm-dd>.pdf */
export function nombreArchivoInforme(organizacion: string, generado: Date = new Date()): string {
  const base = organizacion
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
  const fecha = generado.toISOString().slice(0, 10)
  return `estadisticas-${base || 'organizacion'}-${fecha}.pdf`
}
