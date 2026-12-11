import test from 'node:test'
import assert from 'node:assert/strict'
import {
  agruparCarbono,
  aCsv,
  composicionHidrica,
  evolucionCarbono,
  filtrarCalculos,
  hidricaPorSede,
  opcionesFiltros,
  resumenCarbono,
} from '../src/pages/MisReportes/misReportesDatos.ts'
import type { CalculoCarbono } from '../src/services/calculosService.ts'
import type { CalculoHidrico } from '../src/types/hidricosCalculo.ts'

function carbono(parcial: Partial<CalculoCarbono>): CalculoCarbono {
  return {
    id: '1',
    organizacionId: '10',
    organizacionNombre: 'Org A',
    periodoId: '100',
    periodoNombre: '2025',
    versionId: '1',
    numeroVersion: '1',
    metodologiaNombre: 'GHG',
    estado: 'CALCULADO',
    totalCo2e: '1000',
    toneladasCo2e: '1',
    unidadesProducidas: '',
    unidadFuncional: '',
    intensidadCo2e: '',
    unidadResultado: 'kg CO2e',
    observacion: '',
    fechaCalculo: '2025-01-10T00:00:00Z',
    lineas: [],
    omitidos: [],
    porAlcance: [],
    porFuente: [],
    porActividad: [],
    porSubcategoria: [],
    porGas: [],
    resumenConsolidacion: null,
    ...parcial,
  }
}

function hidrico(parcial: Partial<CalculoHidrico>): CalculoHidrico {
  return {
    id: '1',
    organizacionId: '10',
    organizacionNombre: 'Org A',
    sedeId: '5',
    sedeNombre: 'Sede Norte',
    ambito: 'SEDE',
    periodoId: '100',
    periodoNombre: '2025',
    versionId: '1',
    metodologiaNombre: 'WFN',
    numeroVersion: '1',
    estado: 'CALCULADO',
    unidadResultadoSimbolo: 'm³',
    versionMotor: null,
    totalHuella: '100',
    totalConsumoFisico: '80',
    totalVerde: '20',
    totalAzul: '50',
    totalGris: '30',
    totalIndirecto: null,
    porcentajeVerde: 20,
    porcentajeAzul: 50,
    observacion: null,
    fechaCalculo: '2025-01-10T00:00:00Z',
    resultados: [],
    ...parcial,
  }
}

test('el resumen de carbono ordena por fecha y calcula la variación del último cálculo', () => {
  const lista = [
    carbono({ id: '2', toneladasCo2e: '3', totalCo2e: '3000', fechaCalculo: '2025-03-01T00:00:00Z' }),
    carbono({ id: '1', toneladasCo2e: '2', totalCo2e: '2000', fechaCalculo: '2025-01-01T00:00:00Z' }),
  ]
  const resumen = resumenCarbono(lista)
  assert.equal(resumen.cantidad, 2)
  assert.equal(resumen.total, 5)
  assert.equal(resumen.ultimo, 3)
  assert.equal(resumen.variacion, 50)
  assert.deepEqual(evolucionCarbono(lista).map((p) => p.clave), ['1', '2'])
})

test('los desgloses de carbono se suman en toneladas con el factor de cada cálculo', () => {
  const lista = [
    carbono({ id: '1', totalCo2e: '2000', toneladasCo2e: '2', porAlcance: [{ nombre: 'Alcance 1', valorCo2e: '1500', porcentaje: 75 }, { nombre: 'Alcance 2', valorCo2e: '500', porcentaje: 25 }] }),
    carbono({ id: '2', totalCo2e: '1000', toneladasCo2e: '1', porAlcance: [{ nombre: 'Alcance 1', valorCo2e: '1000', porcentaje: 100 }] }),
  ]
  const puntos = agruparCarbono(lista, 'porAlcance')
  assert.deepEqual(
    puntos.map((p) => [p.nombre, p.valor]),
    [['Alcance 1', 2.5], ['Alcance 2', 0.5]],
  )
  assert.equal(Math.round(puntos[0].porcentaje ?? 0), 83)
})

test('los filtros solo recortan la lista recibida y las opciones salen de ella', () => {
  const lista = [
    carbono({ id: '1', organizacionId: '10', periodoId: '100', periodoNombre: '2025' }),
    carbono({ id: '2', organizacionId: '20', organizacionNombre: 'Org B', periodoId: '200', periodoNombre: '2026' }),
  ]
  const soloB = filtrarCalculos(lista, { organizacionId: '20', periodoId: '', estado: '' })
  assert.deepEqual(soloB.map((c) => c.id), ['2'])
  const opciones = opcionesFiltros(lista, '20')
  assert.equal(opciones.organizaciones.length, 2)
  assert.deepEqual(opciones.periodos.map((p) => p.valor), ['200'])
})

test('la composición hídrica suma azul, verde y gris y agrupa por sede', () => {
  const lista = [
    hidrico({ id: '1' }),
    hidrico({ id: '2', sedeId: null, sedeNombre: null, ambito: 'ORGANIZACION', totalHuella: '50', totalAzul: '50', totalVerde: '0', totalGris: null }),
  ]
  const composicion = composicionHidrica(lista)
  assert.deepEqual(composicion.map((p) => [p.clave, p.valor]), [['azul', 100], ['verde', 20], ['gris', 30]])
  assert.deepEqual(hidricaPorSede(lista).map((p) => [p.nombre, p.valor]), [['Sede Norte', 100], ['Toda la organización', 50]])
})

test('el CSV escapa separadores y comillas', () => {
  assert.equal(aCsv(['a', 'b'], [['x;y', 'di "hola"']]), 'a;b\n"x;y";"di ""hola"""')
})
