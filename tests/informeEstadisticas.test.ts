import test from 'node:test'
import assert from 'node:assert/strict'
import {
  construirInformeEstadisticas,
  nombreArchivoInforme,
  tieneResultados,
} from '../src/pages/Reportes/informeEstadisticas.ts'
import type {
  EstadisticasCarbono,
  FiltrosEstadisticas,
  OpcionesEstadisticas,
} from '../src/services/estadisticasCarbonoService.ts'

/**
 * El PDF se arma con la respuesta que está en pantalla. Estas pruebas comprueban que
 * el documento refleja exactamente esa respuesta y los filtros que la produjeron
 * (el recorte real por sede, actividad, periodo… lo prueban las pruebas funcionales
 * del backend sobre el mismo endpoint).
 */

const GENERADO = new Date('2026-12-01T14:00:00Z')

function opciones(tipo: 'TOTAL' | 'PARCIAL' = 'TOTAL'): OpcionesEstadisticas {
  return {
    organizacion: { id: 7, nombre: 'Planta Norte' },
    acceso: { tipo, sedeIds: tipo === 'TOTAL' ? [1, 2] : [1] },
    sedes:
      tipo === 'TOTAL'
        ? [
            { id: 1, nombre: 'Planta', activa: true },
            { id: 2, nombre: 'Bodega', activa: true },
          ]
        : [{ id: 1, nombre: 'Planta', activa: true }],
    periodos: [
      { id: 10, nombre: 'Abril 2026', fechaInicio: '2026-04-01', fechaFin: '2026-04-30', estado: 'ABIERTO', tieneCalculo: true },
      { id: 11, nombre: 'Mayo 2026', fechaInicio: '2026-05-01', fechaFin: '2026-05-31', estado: 'ABIERTO', tieneCalculo: false },
    ],
    alcances: [
      { id: 1, codigo: 'ALCANCE-1', nombre: 'Alcance 1' },
      { id: 2, codigo: 'ALCANCE-2', nombre: 'Alcance 2' },
    ],
    fuentes: [
      { id: 5, codigo: 'B1-01', nombre: 'Electricidad SIN', categoria: null },
      { id: 6, codigo: 'A1-01', nombre: 'Gas natural', categoria: 'Combustibles' },
    ],
    actividadesOperativas: [
      { id: 3, nombre: 'Caldera', proceso: 'Produccion', sedeId: 1, sede: 'Planta' },
      { id: 4, nombre: 'Cuartos frios', proceso: 'Almacen', sedeId: 2, sede: 'Bodega' },
    ],
    categoriasEmision: [
      { id: 8, codigo: 'A1', nombre: 'Combustión fuente fija', alcanceId: 1 },
      { id: 9, codigo: 'B1', nombre: 'Electricidad', alcanceId: 2 },
    ],
  }
}

function filtros(parcial: Partial<FiltrosEstadisticas> = {}): FiltrosEstadisticas {
  return {
    organizacionId: 7,
    sedeId: null,
    periodoIds: [],
    alcanceIds: [],
    fuenteIds: [],
    actividadOperativaIds: [],
    categoriaEmisionIds: [],
    ...parcial,
  }
}

/** Respuesta con una sola línea (una sede, una actividad, una fuente), como tras filtrar. */
function datosFiltrados(tipo: 'TOTAL' | 'PARCIAL' = 'TOTAL'): EstadisticasCarbono {
  return {
    organizacion: { id: 7, nombre: 'Planta Norte' },
    acceso: { tipo, sedeIds: tipo === 'TOTAL' ? [1, 2] : [1] },
    unidad: { base: 'kg CO2e', presentacion: 't CO2e' },
    indicadores: {
      totalKgCo2e: '200.12345678',
      totalTCo2e: '0.20012345678',
      periodosConsultados: 1,
      periodosConResultados: 1,
      periodosSinCalculo: 0,
      periodosSinResultados: 0,
      lineasResultado: 1,
      intensidad: null,
      variacionUltimoPeriodoPct: null,
    },
    evolucion: [
      {
        periodoId: 10,
        periodo: 'Abril 2026',
        fechaInicio: '2026-04-01',
        fechaFin: '2026-04-30',
        estado: 'CON_RESULTADOS',
        calculoId: 40,
        fechaCalculo: '2026-05-02T15:00:00Z',
        kgCo2e: '200.12345678',
        tCo2e: '0.20012345678',
        lineas: 1,
        alcances: [{ alcanceId: 1, codigo: 'ALCANCE-1', nombre: 'Alcance 1', tCo2e: '0.20012345678' }],
      },
    ],
    porAlcance: [
      { alcanceId: 1, codigo: 'ALCANCE-1', nombre: 'Alcance 1', kgCo2e: '200.12345678', tCo2e: '0.20012345678', porcentaje: 100, lineas: 1 },
    ],
    porFuente: [
      { fuenteId: 6, codigo: 'A1-01', nombre: 'Gas natural', categoria: 'Combustibles', kgCo2e: '200.12345678', tCo2e: '0.20012345678', porcentaje: 100, lineas: 1 },
    ],
    porActividadOperativa: [
      { actividadId: 3, nombre: 'Caldera', proceso: 'Produccion', sedeId: 1, sede: 'Planta', kgCo2e: '200.12345678', tCo2e: '0.20012345678', porcentaje: 100, lineas: 1 },
    ],
    porCategoriaEmision: [
      { categoriaEmisionId: 8, codigo: 'A1', nombre: 'Combustión fuente fija', kgCo2e: '200.12345678', tCo2e: '0.20012345678', porcentaje: 100, lineas: 1 },
    ],
    tabla: [
      {
        periodoId: 10,
        periodo: 'Abril 2026',
        calculoId: 40,
        sedeId: 1,
        sede: 'Planta',
        alcanceId: 1,
        alcance: 'Alcance 1',
        alcanceCodigo: 'ALCANCE-1',
        fuenteId: 6,
        fuente: 'Gas natural',
        actividadOperativaId: 3,
        actividadOperativa: 'Caldera',
        proceso: 'Produccion',
        categoriaEmisionId: 8,
        categoriaEmision: 'A1 Combustión fuente fija',
        lineas: 1,
        kgCo2e: '200.12345678',
        tCo2e: '0.20012345678',
      },
    ],
    trazabilidad: [
      {
        periodoId: 10,
        periodo: 'Abril 2026',
        calculoId: 40,
        fechaCalculo: '2026-05-02T15:00:00Z',
        versionId: 2,
        numeroVersion: '2026',
        metodologia: 'GHG Protocol',
        versionMotor: '2.0.0',
      },
    ],
  }
}

/** Respuesta general: dos sedes, dos alcances, abril con cálculo y mayo sin cálculo. */
function datosGenerales(): EstadisticasCarbono {
  const base = datosFiltrados()
  return {
    ...base,
    indicadores: {
      ...base.indicadores,
      totalKgCo2e: '1000',
      totalTCo2e: '1',
      periodosConsultados: 2,
      periodosSinCalculo: 1,
      lineasResultado: 2,
    },
    evolucion: [
      {
        ...base.evolucion[0],
        kgCo2e: '1000',
        tCo2e: '1',
        lineas: 2,
        alcances: [
          { alcanceId: 1, codigo: 'ALCANCE-1', nombre: 'Alcance 1', tCo2e: '0.2' },
          { alcanceId: 2, codigo: 'ALCANCE-2', nombre: 'Alcance 2', tCo2e: '0.8' },
        ],
      },
      {
        periodoId: 11,
        periodo: 'Mayo 2026',
        fechaInicio: '2026-05-01',
        fechaFin: '2026-05-31',
        estado: 'SIN_CALCULO',
        calculoId: null,
        fechaCalculo: null,
        kgCo2e: null,
        tCo2e: null,
        lineas: 0,
        alcances: [
          { alcanceId: 1, codigo: 'ALCANCE-1', nombre: 'Alcance 1', tCo2e: null },
          { alcanceId: 2, codigo: 'ALCANCE-2', nombre: 'Alcance 2', tCo2e: null },
        ],
      },
    ],
    porAlcance: [
      { alcanceId: 1, codigo: 'ALCANCE-1', nombre: 'Alcance 1', kgCo2e: '200', tCo2e: '0.2', porcentaje: 20, lineas: 1 },
      { alcanceId: 2, codigo: 'ALCANCE-2', nombre: 'Alcance 2', kgCo2e: '800', tCo2e: '0.8', porcentaje: 80, lineas: 1 },
    ],
    tabla: [
      base.tabla[0],
      {
        ...base.tabla[0],
        sedeId: 2,
        sede: 'Bodega',
        alcanceId: 2,
        alcance: 'Alcance 2',
        fuenteId: 5,
        fuente: 'Electricidad SIN',
        actividadOperativaId: 4,
        actividadOperativa: 'Cuartos frios',
        proceso: 'Almacen',
        categoriaEmisionId: 9,
        categoriaEmision: 'B1 Electricidad',
        kgCo2e: '800',
        tCo2e: '0.8',
      },
    ],
  }
}

function filtro(modelo: NonNullable<ReturnType<typeof construirInformeEstadisticas>>, nombre: string) {
  return modelo.filtros.find(([clave]) => clave === nombre)?.[1]
}

function tabla(modelo: NonNullable<ReturnType<typeof construirInformeEstadisticas>>, titulo: string) {
  const encontrada = modelo.tablas.find((item) => item.titulo === titulo)
  assert.ok(encontrada, `falta la tabla ${titulo}`)
  return encontrada
}

test('PDF general: toda la organización, todas las sedes y periodos consultados', () => {
  const modelo = construirInformeEstadisticas(datosGenerales(), opciones(), filtros(), GENERADO)!
  assert.ok(modelo)
  assert.equal(filtro(modelo, 'Organización'), 'Planta Norte')
  assert.equal(filtro(modelo, 'Sede'), 'Todas las sedes: Planta, Bodega')
  assert.equal(filtro(modelo, 'Periodos'), 'Todos (2): Abril 2026, Mayo 2026')
  assert.equal(filtro(modelo, 'Actividad operativa'), 'Todas las actividades')
  assert.equal(modelo.indicadores[0].valor, '1 t CO₂e')
  assert.equal(modelo.indicadores[1].valor, '1 de 2')
  // La tabla del PDF tiene las mismas filas que la de pantalla, en el mismo orden.
  assert.deepEqual(
    tabla(modelo, 'Resultados detallados').filas.map((fila) => fila[1]),
    ['Planta', 'Bodega'],
  )
  // Mayo sin cálculo: «—», nunca 0.
  const mayo = tabla(modelo, 'Evolución por periodo').filas[1]
  assert.deepEqual(mayo, ['Mayo 2026', 'Sin cálculo', '—', '—', '—'])
  const barraMayo = modelo.graficas[0].barras[1]
  assert.equal(barraMayo.valor, null)
  assert.equal(barraMayo.texto, 'Sin cálculo')
  // Alcances por periodo: celdas sin dato en «—».
  assert.deepEqual(tabla(modelo, 'Alcances por periodo (t CO₂e)').filas[1], ['Mayo 2026', '—', '—', '—'])
})

test('PDF por sede: solo la sede elegida, con las filas que devolvió el backend', () => {
  const modelo = construirInformeEstadisticas(datosFiltrados(), opciones(), filtros({ sedeId: 1 }), GENERADO)!
  assert.equal(filtro(modelo, 'Sede'), 'Planta')
  const detalle = tabla(modelo, 'Resultados detallados').filas
  assert.equal(detalle.length, 1)
  assert.ok(detalle.every((fila) => fila[1] === 'Planta'))
  assert.ok(!JSON.stringify(modelo.tablas).includes('Bodega'))
})

test('PDF por actividad operativa: totales y desgloses de esa actividad', () => {
  const modelo = construirInformeEstadisticas(
    datosFiltrados(),
    opciones(),
    filtros({ actividadOperativaIds: [3] }),
    GENERADO,
  )!
  assert.equal(filtro(modelo, 'Actividad operativa'), 'Caldera · Produccion · Planta')
  // La categoría de emisión es otra dimensión y sigue sin filtrar.
  assert.equal(filtro(modelo, 'Categoría de emisión'), 'Todas las categorías')
  assert.equal(modelo.totalExacto, '200.12345678 kg CO2e = 0.20012345678 t CO₂e')
  assert.deepEqual(
    tabla(modelo, 'Emisiones por actividad operativa').filas.map((fila) => fila[0]),
    ['Caldera'],
  )
})

test('PDF por periodo: solo los periodos elegidos', () => {
  const modelo = construirInformeEstadisticas(datosFiltrados(), opciones(), filtros({ periodoIds: [10] }), GENERADO)!
  assert.equal(filtro(modelo, 'Periodos'), 'Abril 2026')
  assert.deepEqual(
    tabla(modelo, 'Evolución por periodo').filas.map((fila) => fila[0]),
    ['Abril 2026'],
  )
  assert.deepEqual(
    tabla(modelo, 'Trazabilidad de los cálculos usados').filas.map((fila) => fila[1]),
    ['#40'],
  )
})

test('PDF con varios filtros: identifica cada filtro aplicado', () => {
  const modelo = construirInformeEstadisticas(
    datosFiltrados(),
    opciones(),
    filtros({
      sedeId: 1,
      periodoIds: [10],
      alcanceIds: [1],
      fuenteIds: [6],
      actividadOperativaIds: [3],
      categoriaEmisionIds: [8],
    }),
    GENERADO,
  )!
  assert.deepEqual(Object.fromEntries(modelo.filtros), {
    Organización: 'Planta Norte',
    Acceso: 'Total: todas las sedes de la organización',
    Sede: 'Planta',
    Periodos: 'Abril 2026',
    Alcance: 'Alcance 1',
    'Fuente de emisión': 'Gas natural',
    'Actividad operativa': 'Caldera · Produccion · Planta',
    'Categoría de emisión': 'A1 Combustión fuente fija',
  })
})

test('PDF con acceso parcial: declara que solo incluye las sedes asignadas', () => {
  const modelo = construirInformeEstadisticas(datosFiltrados('PARCIAL'), opciones('PARCIAL'), filtros(), GENERADO)!
  assert.equal(modelo.acceso, 'PARCIAL')
  assert.equal(filtro(modelo, 'Sede'), 'Todas las sedes asignadas al usuario: Planta')
  assert.ok(!JSON.stringify(modelo).includes('Bodega'))
})

test('PDF sin resultados: no se genera ningún documento', () => {
  const vacio = datosFiltrados()
  vacio.indicadores = { ...vacio.indicadores, totalKgCo2e: null, totalTCo2e: null, lineasResultado: 0 }
  vacio.tabla = []
  assert.equal(tieneResultados(vacio), false)
  assert.equal(construirInformeEstadisticas(vacio, opciones(), filtros({ sedeId: 2 }), GENERADO), null)
  assert.equal(tieneResultados(datosFiltrados()), true)
})

test('nombre de archivo sin caracteres problemáticos', () => {
  assert.equal(nombreArchivoInforme('Fábrica de Empaques S.A.S.', GENERADO), 'estadisticas-fabrica-de-empaques-s-a-s-2026-12-01.pdf')
})
