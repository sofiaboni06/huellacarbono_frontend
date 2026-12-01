import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aNumeroGrafica,
  alternarId,
  claveAlcance,
  etiquetaEstadoPeriodo,
  filasAlcancesPorPeriodo,
  formatoDecimal,
  formatoToneladas,
  formatoVariacion,
  SIN_DATO,
} from '../src/pages/Reportes/estadisticasFormato.ts'

test('un valor ausente nunca se convierte en cero', () => {
  assert.equal(aNumeroGrafica(null), null)
  assert.equal(aNumeroGrafica(undefined), null)
  assert.equal(aNumeroGrafica(''), null)
  assert.equal(formatoDecimal(null), SIN_DATO)
  assert.equal(formatoToneladas(null), SIN_DATO)
  assert.equal(formatoVariacion(null), SIN_DATO)
})

test('un cero real sí se muestra como cero', () => {
  assert.equal(aNumeroGrafica('0'), 0)
  assert.equal(formatoDecimal('0'), '0')
})

test('convierte el texto decimal del backend solo para graficar', () => {
  assert.equal(aNumeroGrafica('2.6'), 2.6)
  assert.equal(aNumeroGrafica('1500.00000000'), 1500)
  assert.equal(aNumeroGrafica('abc'), null)
})

test('formatea toneladas en es-CO con la unidad', () => {
  assert.equal(formatoToneladas('2.5'), '2,5 t CO₂e')
  assert.equal(formatoDecimal('1500'), '1.500')
  // Valores pequeños no se redondean a un 0 engañoso.
  assert.notEqual(formatoDecimal('0.0004'), '0')
})

test('la variación lleva signo', () => {
  assert.equal(formatoVariacion(12.4), '+12,4 %')
  assert.equal(formatoVariacion(-3), '−3 %')
})

test('etiqueta los estados de periodo', () => {
  assert.equal(etiquetaEstadoPeriodo('SIN_CALCULO'), 'Sin cálculo')
  assert.equal(etiquetaEstadoPeriodo('SIN_RESULTADOS_EN_FILTRO'), 'Sin resultados con los filtros')
})

test('pivota alcances por periodo conservando los nulos', () => {
  const filas = filasAlcancesPorPeriodo([
    {
      periodo: 'Abril',
      estado: 'CON_RESULTADOS',
      tCo2e: '2.5',
      alcances: [
        { alcanceId: 1, tCo2e: '1.7' },
        { alcanceId: 2, tCo2e: '0.8' },
        { alcanceId: 3, tCo2e: null },
      ],
    },
    { periodo: 'Mayo', estado: 'SIN_CALCULO', tCo2e: null, alcances: [{ alcanceId: 1, tCo2e: null }] },
  ])
  assert.equal(filas[0][claveAlcance(1)], 1.7)
  assert.equal(filas[0][claveAlcance(3)], null)
  assert.equal(filas[1].total, null)
  assert.equal(filas[1][claveAlcance(1)], null)
})

test('alterna ids de periodos', () => {
  assert.deepEqual(alternarId([1, 2], 2), [1])
  assert.deepEqual(alternarId([1], 3), [1, 3])
})

test('cada alcance conserva su color aunque cambien los filtros o el orden', async () => {
  const { colorAlcance, colorAlcanceHex, numeroAlcance } = await import(
    '../src/pages/Reportes/estadisticasFormato.ts'
  )
  const uno = { alcanceId: 41, codigo: 'ALCANCE-1', nombre: 'Alcance 1' }
  const dos = { alcanceId: 42, codigo: 'ALCANCE-2', nombre: 'Alcance 2' }
  const tres = { alcanceId: 43, codigo: 'ALCANCE-3', nombre: 'Alcance 3' }
  assert.equal(numeroAlcance(uno), 1)
  assert.equal(numeroAlcance({ codigo: null, nombre: 'Alcance 3' }), 3)

  const todos = [uno, dos, tres].map(colorAlcance)
  // Filtrando solo «Alcance 2», sigue con su color (antes tomaba el del primero).
  assert.equal(colorAlcance(dos), todos[1])
  assert.equal([dos].map(colorAlcance)[0], todos[1])
  // El orden de los datos no cambia el color.
  assert.deepEqual([tres, uno, dos].map(colorAlcance), [todos[2], todos[0], todos[1]])
  assert.equal(new Set(todos).size, 3)
  // El PDF usa el mismo color en hexadecimal.
  assert.equal(colorAlcanceHex(uno), '#00c9d8')
  assert.equal(colorAlcanceHex(dos), '#258fef')
  assert.equal(colorAlcanceHex(tres), '#42d879')
  // Un alcance sin número usa su id, también estable.
  const otro = { alcanceId: 99, codigo: 'OTRO', nombre: 'Otro alcance' }
  assert.equal(colorAlcance(otro), colorAlcance({ ...otro }))
  assert.ok(!todos.includes(colorAlcance(otro)))
})

test('al recortar opciones se quitan solo las selecciones que ya no existen', async () => {
  const { depurarSeleccion } = await import('../src/pages/Reportes/estadisticasFormato.ts')
  const seleccion = {
    organizacionId: 7,
    sedeId: 2,
    periodoIds: [10, 11],
    alcanceIds: [2],
    fuenteIds: [5],
    actividadOperativaIds: [3],
    categoriaEmisionIds: [9],
  }
  const disponibles = {
    alcances: [{ id: 2 }],
    fuentes: [{ id: 5 }],
    actividadesOperativas: [{ id: 4 }],
    categoriasEmision: [{ id: 9 }],
  }
  const depurada = depurarSeleccion(seleccion, disponibles)
  assert.deepEqual(depurada.actividadOperativaIds, [])
  assert.deepEqual(depurada.fuenteIds, [5])
  // Sede y periodos (varios) no se tocan.
  assert.equal(depurada.sedeId, 2)
  assert.deepEqual(depurada.periodoIds, [10, 11])
  // Sin cambios devuelve el mismo objeto: no provoca otra consulta.
  const valida = { ...seleccion, actividadOperativaIds: [4] }
  assert.equal(depurarSeleccion(valida, disponibles), valida)
})
