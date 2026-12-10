import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aplicarPresetHidrico,
  construirInformeHidrico,
  crearOpcionesExportacion,
  evaluarEstadoHidrico,
  nombreArchivoInformeHidrico,
  PRESETS_HIDRICOS,
  type OpcionesExportacionHidrica,
} from '../src/pages/Calculos/informeHidrico.ts'
import type { RegistroDatoHidrico } from '../src/types/hidricos.ts'
import type { CalculoHidrico } from '../src/types/hidricosCalculo.ts'

const GENERADO = new Date('2026-12-10T09:00:00Z')

function resultado(): CalculoHidrico {
  return {
    id: 'calc-1',
    organizacionId: '1',
    organizacionNombre: 'Servicio Nacional de Aprendizaje',
    sedeId: '2',
    sedeNombre: 'CPTI',
    ambito: 'SEDE',
    periodoId: '3',
    periodoNombre: '2026-Hídrica-Demo',
    versionId: '4',
    metodologiaNombre: 'Water Footprint Network',
    numeroVersion: '1.0',
    estado: 'CALCULADO',
    unidadResultadoSimbolo: 'm³',
    versionMotor: 'hidrico-1.0.0',
    totalHuella: '100',
    totalConsumoFisico: '60',
    totalVerde: '10',
    totalAzul: '50',
    totalGris: '30',
    totalIndirecto: '10',
    porcentajeVerde: 16.67,
    porcentajeAzul: 83.33,
    observacion: null,
    fechaCalculo: '2026-12-09T10:00:00Z',
    resultados: [
      {
        id: 'l1',
        modalidad: 'DIRECTO',
        componenteCodigo: 'VERDE',
        componenteNombre: 'Agua verde',
        actividadNombre: 'Cultivo de café',
        productoNombre: null,
        valor: '10',
        unidadSimbolo: 'm³',
        formula: 'V = área × ET verde',
        fuenteMetodologica: 'Water Footprint Network 2011',
      },
      {
        id: 'l2',
        modalidad: 'DIRECTO',
        componenteCodigo: 'AZUL',
        componenteNombre: 'Agua azul',
        actividadNombre: 'Cultivo de café',
        productoNombre: null,
        valor: '50',
        unidadSimbolo: 'm³',
        formula: 'HH azul = captación − retorno',
        fuenteMetodologica: 'Water Footprint Network 2011',
      },
      {
        id: 'l3',
        modalidad: 'DIRECTO',
        componenteCodigo: 'GRIS',
        componenteNombre: 'Agua gris',
        actividadNombre: 'Cultivo de café',
        productoNombre: null,
        valor: '30',
        unidadSimbolo: 'm³',
        formula: 'HH gris = (Ceff − Cnat) / (Cmax − Cnat) × vertido',
        fuenteMetodologica: 'Water Footprint Network 2011',
      },
      {
        id: 'l4',
        modalidad: 'INDIRECTO',
        componenteCodigo: 'TOTAL',
        componenteNombre: 'Producto',
        actividadNombre: 'Cultivo de café',
        productoNombre: 'Café tostado',
        valor: '10',
        unidadSimbolo: 'm³',
        formula: 'HH producto = cantidad × factor',
        fuenteMetodologica: 'Mekonnen & Hoekstra 2012',
      },
    ],
  }
}

function registros(): RegistroDatoHidrico[] {
  return [
    {
      id: 'r1',
      tipo: 'verde',
      estado: 'validado',
      fechaRegistro: '2026-12-01',
      cultivo: 'Café',
      areaCultivada: 100,
      unidadArea: 'm²',
      et0: 5,
      kc: 0.84,
      precipitacionEfectiva: 2,
      evapotranspiracionVerde: 2.2,
      cicloProductivo: 'Anual 2026',
    },
    {
      id: 'r2',
      tipo: 'azul',
      estado: 'validado',
      fechaRegistro: '2026-12-01',
      actividad: 'Cultivo de café',
      origenAgua: 'Río',
      volumenCaptado: 100,
      unidadVolumen: 'm³',
      evaporacion: 0,
      cantidadIncorporada: 50,
      volumenRetornado: 50,
      cuencaOrigen: 'Cuenca del Río Cauca',
      lugarDescarga: 'Río Cauca',
      fecha: '2026-12-09',
    },
    {
      id: 'r3',
      tipo: 'gris',
      estado: 'validado',
      fechaRegistro: '2026-12-01',
      actividad: 'Cultivo de café',
      cuerpoReceptor: 'Río / Quebrada local',
      volumenVertimiento: 20,
      unidadVolumen: 'm³',
      contaminante: 'Demanda química de oxígeno',
      concentracion: 100,
      concentracionNatural: 10,
      criterioCalidadAmbiental: 200,
      unidadConcentracion: 'mg/L',
      fuenteDocumental: 'Laboratorio 2026',
      soporteLaboratorio: new File(['lab'], 'lab.pdf'),
    },
    {
      id: 'r4',
      tipo: 'producto',
      estado: 'validado',
      fechaRegistro: '2026-12-01',
      productoId: 'p1',
      producto: 'Café tostado',
      categoria: 'Agrícola',
      presentacion: '1 kg',
      cantidad: 5,
      unidad: 'kg',
      paisOrigen: 'Colombia',
      regionProcedencia: 'Cauca',
      factor: {
        id: 'f1',
        valor: '2',
        unidadEntrada: 'kg',
        unidadSalida: 'm³',
        fuente: 'Mekonnen & Hoekstra',
        region: 'Global',
        referencia: '2012',
      },
    },
  ]
}

function opcionesTodo(): OpcionesExportacionHidrica {
  return crearOpcionesExportacion('pdf')
}

test('el informe conserva identificación, totales y secciones', () => {
  const modelo = construirInformeHidrico(
    resultado(),
    registros(),
    { actividadNombre: 'Cultivo de café' },
    opcionesTodo(),
    GENERADO,
  )
  assert.equal(modelo.organizacion, 'Servicio Nacional de Aprendizaje')
  assert.equal(modelo.sede, 'CPTI')
  assert.equal(modelo.periodo, '2026-Hídrica-Demo')
  assert.equal(modelo.total, 100)
  assert.equal(modelo.unidad, 'm³')
  assert.equal(modelo.estado.id, 'calculado')
  assert.equal(modelo.secciones.length, 13)
  assert.ok(modelo.bloques.some((bloque) => bloque.id === 'verde'))
  assert.ok(modelo.bloques.some((bloque) => bloque.id === 'extracciones'))
  assert.ok(modelo.bloques.some((bloque) => bloque.id === 'retornos'))
})

test('las secciones de productos y gris muestran los datos capturados', () => {
  const modelo = construirInformeHidrico(resultado(), registros(), {}, opcionesTodo(), GENERADO)
  const gris = modelo.bloques.find((bloque) => bloque.id === 'gris')
  const productos = modelo.bloques.find((bloque) => bloque.id === 'productos')
  assert.ok(gris?.filas.some((fila) => fila.concepto.includes('Demanda química')))
  assert.ok(productos?.filas.some((fila) => fila.concepto === 'Café tostado'))
})

test('la trazabilidad incluye fórmula, cantidades, factor y fuente', () => {
  const modelo = construirInformeHidrico(resultado(), registros(), {}, opcionesTodo(), GENERADO)
  assert.equal(modelo.trazabilidad.length, 4)
  const azul = modelo.trazabilidad.find((linea) => linea.componente === 'Agua azul')
  assert.equal(azul?.cantidadNormalizada, '50 m³')
  assert.equal(azul?.formula, 'HH azul = captación − retorno')
  const producto = modelo.trazabilidad.find((linea) => linea.componente === 'Producto / indirecta')
  assert.equal(producto?.anioReferencia, '2012')
  assert.equal(producto?.fuente, 'Mekonnen & Hoekstra')
})

test('el preset solo verde excluye azul, gris y productos', () => {
  const preset = PRESETS_HIDRICOS.find((item) => item.id === 'verde')
  assert.ok(preset)
  const opciones = aplicarPresetHidrico(preset, crearOpcionesExportacion('pdf'))
  assert.equal(opciones.secciones.verde, true)
  assert.equal(opciones.secciones.azul, false)
  assert.equal(opciones.secciones.gris, false)
  assert.equal(opciones.secciones.productos, false)
  const modelo = construirInformeHidrico(resultado(), registros(), {}, opciones, GENERADO)
  assert.deepEqual(
    modelo.bloques.map((bloque) => bloque.id),
    ['verde', 'consumoFisico'],
  )
})

test('detecta datos pendientes y marca el resultado como parcial', () => {
  const pendientes = registros().map((registro) =>
    registro.tipo === 'gris'
      ? { ...registro, soporteLaboratorio: null }
      : registro.tipo === 'producto'
        ? { ...registro, factor: null, estado: 'pendiente' as const }
        : registro,
  )
  const estado = evaluarEstadoHidrico(resultado(), pendientes)
  assert.equal(estado.id, 'parcial')
  assert.ok(estado.problemas.some((problema) => problema.includes('factor oficial')))
  assert.ok(estado.problemas.some((problema) => problema.includes('soporte de laboratorio')))
})

test('detecta un resultado sin datos calculables', () => {
  const vacio = {
    ...resultado(),
    resultados: [],
    totalHuella: '0',
    totalConsumoFisico: '0',
    totalVerde: '0',
    totalAzul: '0',
    totalGris: '0',
    totalIndirecto: '0',
  }
  const estado = evaluarEstadoHidrico(vacio, [])
  assert.equal(estado.id, 'sin-datos')
})

test('el nombre de archivo no contiene caracteres problemáticos', () => {
  const modelo = construirInformeHidrico(resultado(), registros(), {}, opcionesTodo(), GENERADO)
  const nombre = nombreArchivoInformeHidrico(modelo, 'pdf')
  assert.match(nombre, /^Huella_Hidrica_Servicio_Nacional_de_Aprendizaje_2026_Hidrica_Demo\.pdf$/)
})
