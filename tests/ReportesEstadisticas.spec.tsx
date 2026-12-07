import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PerfilProvider } from '../src/context/PerfilContext'
import type {
  EstadisticasCarbono,
  FiltrosEstadisticas,
  OpcionesEstadisticas,
} from '../src/services/estadisticasCarbonoService'

/**
 * La vista no calcula: muestra lo que devuelve el backend de estadísticas.
 * Aquí se sustituye el servicio por respuestas con la forma real del endpoint
 * (los valores son los del escenario de tests/functional/estadisticas_carbono.spec.ts).
 */

const { organizacionesMock, opcionesMock, estadisticasMock, informeMock, pdfMock, descargarMock, avisarMock } =
  vi.hoisted(() => ({
    organizacionesMock: vi.fn(),
    opcionesMock: vi.fn(),
    estadisticasMock: vi.fn(),
    informeMock: vi.fn(),
    pdfMock: vi.fn(),
    descargarMock: vi.fn(),
    avisarMock: vi.fn(),
  }))

vi.mock('../src/services/estadisticasCarbonoService', async (original) => ({
  ...(await original<typeof import('../src/services/estadisticasCarbonoService')>()),
  listarOrganizacionesEstadisticas: organizacionesMock,
  obtenerOpcionesEstadisticas: opcionesMock,
  obtenerEstadisticasCarbono: estadisticasMock,
}))
vi.mock('../src/services/calculosService', () => ({ obtenerInformeCarbono: informeMock }))
vi.mock('../src/utils/generarPdf', () => ({ crearInformePdf: vi.fn(), descargarArchivo: descargarMock }))
vi.mock('../src/utils/pdfEstadisticas', () => ({ crearPdfEstadisticas: pdfMock }))
vi.mock('../src/components/layout/PlantillaVista', async (original) => ({
  ...(await original<typeof import('../src/components/layout/PlantillaVista')>()),
  useAviso: () => avisarMock,
}))

import Reportes from '../src/pages/Reportes/Reportes'

function renderReportes() {
  return render(
    <MemoryRouter initialEntries={['/reportes']}>
      <PerfilProvider>
        <Reportes />
      </PerfilProvider>
    </MemoryRouter>,
  )
}
import { ErrorApi } from '../src/services/api'
import { consultaEstadisticas, consultaOpciones } from '../src/services/estadisticasCarbonoService'
import type { ModeloInformeEstadisticas } from '../src/pages/Reportes/informeEstadisticas'

beforeAll(() => {
  // Recharts mide su contenedor con ResizeObserver, que jsdom no trae.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  sessionStorage.clear()
})

function opciones(tipo: 'TOTAL' | 'PARCIAL' = 'TOTAL'): OpcionesEstadisticas {
  return {
    organizacion: { id: 7, nombre: 'Planta Norte' },
    acceso: { tipo, sedeIds: tipo === 'TOTAL' ? [1, 2] : [1] },
    sedes: tipo === 'TOTAL'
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
      { id: 1, codigo: 'A1', nombre: 'Alcance 1' },
      { id: 2, codigo: 'A2', nombre: 'Alcance 2' },
    ],
    fuentes: [{ id: 5, codigo: 'B1-01', nombre: 'Electricidad SIN', categoria: null }],
    actividadesOperativas: [
      { id: 3, nombre: 'Caldera', proceso: 'Produccion', sedeId: 1, sede: 'Planta' },
      { id: 4, nombre: 'Cuartos frios', proceso: 'Almacen', sedeId: 2, sede: 'Bodega' },
    ],
    categoriasEmision: [{ id: 3, codigo: 'A2', nombre: 'Combustión móvil', alcanceId: 1 }],
  }
}

function estadisticas(tipo: 'TOTAL' | 'PARCIAL' = 'TOTAL'): EstadisticasCarbono {
  return {
    organizacion: { id: 7, nombre: 'Planta Norte' },
    acceso: { tipo, sedeIds: [1, 2] },
    unidad: { base: 'kg CO2e', presentacion: 't CO2e' },
    indicadores: {
      totalKgCo2e: '2500',
      totalTCo2e: '2.5',
      periodosConsultados: 2,
      periodosConResultados: 1,
      periodosSinCalculo: 1,
      periodosSinResultados: 0,
      lineasResultado: 3,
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
        kgCo2e: '2500',
        tCo2e: '2.5',
        lineas: 3,
        alcances: [
          { alcanceId: 1, codigo: 'A1', nombre: 'Alcance 1', tCo2e: '1.7' },
          { alcanceId: 2, codigo: 'A2', nombre: 'Alcance 2', tCo2e: '0.8' },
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
          { alcanceId: 1, codigo: 'A1', nombre: 'Alcance 1', tCo2e: null },
          { alcanceId: 2, codigo: 'A2', nombre: 'Alcance 2', tCo2e: null },
        ],
      },
    ],
    porAlcance: [
      { alcanceId: 1, codigo: 'A1', nombre: 'Alcance 1', kgCo2e: '1700', tCo2e: '1.7', porcentaje: 68, lineas: 2 },
      { alcanceId: 2, codigo: 'A2', nombre: 'Alcance 2', kgCo2e: '800', tCo2e: '0.8', porcentaje: 32, lineas: 1 },
    ],
    porFuente: [
      { fuenteId: 5, codigo: 'B1-01', nombre: 'Electricidad SIN', categoria: null, kgCo2e: '800', tCo2e: '0.8', porcentaje: 32, lineas: 1 },
    ],
    porActividadOperativa: [
      { actividadId: 3, nombre: 'Caldera', proceso: 'Produccion', sedeId: 1, sede: 'Planta', kgCo2e: '200', tCo2e: '0.2', porcentaje: 8, lineas: 1 },
    ],
    porCategoriaEmision: [
      { categoriaEmisionId: 3, codigo: 'A2', nombre: 'Combustión móvil', kgCo2e: '1500', tCo2e: '1.5', porcentaje: 60, lineas: 1 },
    ],
    tabla: [
      {
        periodoId: 10,
        periodo: 'Abril 2026',
        calculoId: 40,
        sedeId: 2,
        sede: 'Bodega',
        alcanceId: 2,
        alcance: 'Alcance 2',
        alcanceCodigo: 'A2',
        fuenteId: 5,
        fuente: 'Electricidad SIN',
        actividadOperativaId: 4,
        actividadOperativa: 'Cuartos frios',
        proceso: 'Almacen',
        categoriaEmisionId: 9,
        categoriaEmision: 'B1 Electricidad',
        lineas: 1,
        kgCo2e: '800',
        tCo2e: '0.8',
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

function prepararBackend(tipo: 'TOTAL' | 'PARCIAL' = 'TOTAL') {
  organizacionesMock.mockResolvedValue([
    { id: 7, nombre: 'Planta Norte' },
    { id: 8, nombre: 'Planta Sur' },
  ])
  opcionesMock.mockResolvedValue(opciones(tipo))
  estadisticasMock.mockImplementation(async (filtros: FiltrosEstadisticas) => ({
    ...estadisticas(tipo),
    organizacion: { id: filtros.organizacionId, nombre: 'Planta Norte' },
  }))
}

function ultimosFiltros(): FiltrosEstadisticas {
  return estadisticasMock.mock.calls.at(-1)![0] as FiltrosEstadisticas
}

function elegirPeriodo(nombre: RegExp) {
  fireEvent.click(screen.getByLabelText('Periodos'))
  fireEvent.click(screen.getByRole('option', { name: nombre }))
}

describe('Estadísticas de huella de carbono', () => {
  it('carga la organización del backend y muestra los KPIs reales', async () => {
    prepararBackend()
    renderReportes()

    expect(await screen.findByText('2,5 t CO₂e')).toBeTruthy()
    expect(screen.getByTestId('kpi-periodos').textContent).toBe('1 de 2')
    // Sin dos periodos con resultados no hay variación: «—», no 0 %.
    expect(screen.getByTestId('kpi-variacion').textContent).toBe('—')
    expect(ultimosFiltros()).toMatchObject({ organizacionId: 7, sedeId: null, periodoIds: [] })
  })

  it('distingue el periodo sin cálculo de un valor cero', async () => {
    prepararBackend()
    renderReportes()
    const estados = await screen.findByLabelText('Periodos sin valor')
    expect(estados.textContent).toContain('Mayo 2026')
    expect(estados.textContent).toContain('Sin cálculo')
  })

  it('vuelve a consultar al cambiar cada filtro', async () => {
    prepararBackend()
    renderReportes()
    await screen.findByText('2,5 t CO₂e')
    await waitFor(() => expect((screen.getByLabelText('Sede') as HTMLSelectElement).disabled).toBe(false))

    fireEvent.change(screen.getByLabelText('Sede'), { target: { value: '2' } })
    await waitFor(() => expect(ultimosFiltros().sedeId).toBe(2))
    await waitFor(() => expect((screen.getByLabelText('Alcance') as HTMLSelectElement).disabled).toBe(false))

    fireEvent.change(screen.getByLabelText('Alcance'), { target: { value: '1' } })
    await waitFor(() => expect(ultimosFiltros().alcanceIds).toEqual([1]))

    fireEvent.change(screen.getByLabelText('Fuente de emisión'), { target: { value: '5' } })
    await waitFor(() => expect(ultimosFiltros().fuenteIds).toEqual([5]))

    fireEvent.change(screen.getByLabelText('Categoría de emisión'), { target: { value: '3' } })
    await waitFor(() => expect(ultimosFiltros().categoriaEmisionIds).toEqual([3]))
    // La categoría de emisión no se confunde con la actividad operativa de mismo id.
    expect(ultimosFiltros().actividadOperativaIds).toEqual([])

    elegirPeriodo(/Abril 2026/)
    await waitFor(() => expect(ultimosFiltros().periodoIds).toEqual([10]))
    await waitFor(() => expect((screen.getByLabelText('Alcance') as HTMLSelectElement).disabled).toBe(false))

    fireEvent.click(screen.getByRole('button', { name: /Limpiar filtros/ }))
    await waitFor(() =>
      expect(ultimosFiltros()).toMatchObject({ sedeId: null, alcanceIds: [], fuenteIds: [], periodoIds: [] }),
    )
  })

  it('al cambiar de organización reinicia los filtros y la recuerda solo en Reportes', async () => {
    prepararBackend()
    renderReportes()
    await screen.findByText('2,5 t CO₂e')
    fireEvent.change(screen.getByLabelText('Organización'), { target: { value: '8' } })
    await waitFor(() => expect(ultimosFiltros().organizacionId).toBe(8))
    expect(opcionesMock).toHaveBeenLastCalledWith(8, { sedeId: null, periodoIds: [] })
    expect(sessionStorage.getItem('hv:reportes:organizacion')).toBe('8')
  })

  it('vuelve a pedir las opciones solo al cambiar sede o periodos y quita selecciones que ya no existen', async () => {
    prepararBackend()
    // En la sede 2 no hay resultados de la fuente 5.
    opcionesMock.mockImplementation(async (_organizacionId: number, ambito?: { sedeId: number | null }) =>
      ambito?.sedeId === 2 ? { ...opciones(), fuentes: [] } : opciones(),
    )
    renderReportes()
    await screen.findByText('2,5 t CO₂e')
    await waitFor(() => expect((screen.getByLabelText('Sede') as HTMLSelectElement).disabled).toBe(false))
    expect(opcionesMock).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByLabelText('Fuente de emisión'), { target: { value: '5' } })
    await waitFor(() => expect(ultimosFiltros().fuenteIds).toEqual([5]))
    // La fuente no recorta las opciones: no hay otra petición.
    expect(opcionesMock).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByLabelText('Sede'), { target: { value: '2' } })
    await waitFor(() => expect(opcionesMock).toHaveBeenLastCalledWith(7, { sedeId: 2, periodoIds: [] }))
    // La fuente 5 no existe en la sede 2: se quita del filtro.
    await waitFor(() => expect(ultimosFiltros()).toMatchObject({ sedeId: 2, fuenteIds: [] }))
    await waitFor(() => expect((screen.getByLabelText('Sede') as HTMLSelectElement).disabled).toBe(false))

    elegirPeriodo(/Abril 2026/)
    await waitFor(() => expect(opcionesMock).toHaveBeenLastCalledWith(7, { sedeId: 2, periodoIds: [10] }))
    expect(opcionesMock).toHaveBeenCalledTimes(3)
  })

  it('ofrece el PDF con acceso total y parcial, y lo arma con los filtros activos', async () => {
    prepararBackend('TOTAL')
    pdfMock.mockResolvedValue(new Blob(['%PDF'], { type: 'application/pdf' }))
    const { unmount } = renderReportes()
    await screen.findByText('2,5 t CO₂e')
    await waitFor(() => expect((screen.getByLabelText('Sede') as HTMLSelectElement).disabled).toBe(false))

    // Con una sede elegida el botón sigue disponible.
    fireEvent.change(screen.getByLabelText('Sede'), { target: { value: '2' } })
    await waitFor(() => expect(ultimosFiltros().sedeId).toBe(2))
    const boton = await screen.findByRole('button', { name: /Descargar PDF/ })
    await waitFor(() => expect((boton as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(boton)

    await waitFor(() => expect(pdfMock).toHaveBeenCalledTimes(1))
    const modelo = pdfMock.mock.calls[0][0] as ModeloInformeEstadisticas
    expect(Object.fromEntries(modelo.filtros)).toMatchObject({ Organización: 'Planta Norte', Sede: 'Bodega' })
    expect(modelo.indicadores[0].valor).toBe('2,5 t CO₂e')
    expect(modelo.tablas.find((tabla) => tabla.titulo === 'Resultados detallados')?.filas).toHaveLength(1)
    await waitFor(() => expect(descargarMock).toHaveBeenCalledTimes(1))
    expect(descargarMock.mock.calls[0][0]).toMatch(/^estadisticas-planta-norte-\d{4}-\d{2}-\d{2}\.pdf$/)
    unmount()

    prepararBackend('PARCIAL')
    renderReportes()
    await screen.findByText('2,5 t CO₂e')
    expect(screen.getByText(/sedes asignadas a tu usuario/)).toBeTruthy()
    const parcial = await screen.findByRole('button', { name: /Descargar PDF/ })
    await waitFor(() => expect((parcial as HTMLButtonElement).disabled).toBe(false))
  })

  it('sin resultados deshabilita la descarga y lo explica, sin generar documento', async () => {
    prepararBackend()
    estadisticasMock.mockImplementation(async () => {
      const vacio = estadisticas()
      return {
        ...vacio,
        indicadores: { ...vacio.indicadores, totalKgCo2e: null, totalTCo2e: null, lineasResultado: 0 },
        porAlcance: [],
        porFuente: [],
        porActividadOperativa: [],
        porCategoriaEmision: [],
        tabla: [],
        trazabilidad: [],
      }
    })
    renderReportes()
    const boton = await screen.findByRole('button', { name: /Descargar PDF/ })
    expect((boton as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('No hay resultados para descargar con los filtros seleccionados.')).toBeTruthy()
    fireEvent.click(boton)
    expect(pdfMock).not.toHaveBeenCalled()
  })

  it('un mismo error de organización se avisa una sola vez', async () => {
    organizacionesMock.mockResolvedValue([{ id: 7, nombre: 'Planta Norte' }])
    opcionesMock.mockRejectedValue(new ErrorApi('El recurso no existe', 404))
    estadisticasMock.mockRejectedValue(new ErrorApi('El recurso no existe', 404))
    renderReportes()
    expect(await screen.findByText('No tienes acceso a esa organización o ya no existe.')).toBeTruthy()
    await waitFor(() => expect(estadisticasMock).toHaveBeenCalled())
    await waitFor(() => expect(opcionesMock).toHaveBeenCalled())
    // Opciones y estadísticas fallan con el mismo 404: un solo aviso.
    await new Promise((resolver) => setTimeout(resolver, 20))
    expect(avisarMock).toHaveBeenCalledTimes(1)
    expect(avisarMock).toHaveBeenCalledWith('No tienes acceso a esa organización o ya no existe.', 'error')
  })

  it('errores distintos sí se avisan por separado', async () => {
    organizacionesMock.mockResolvedValue([{ id: 7, nombre: 'Planta Norte' }])
    opcionesMock.mockRejectedValue(new ErrorApi('Sin conexión', 0))
    estadisticasMock.mockRejectedValue(new ErrorApi('Unidades mezcladas', 409))
    renderReportes()
    await waitFor(() => expect(avisarMock).toHaveBeenCalledTimes(2))
    expect(avisarMock).toHaveBeenCalledWith('No fue posible comunicarse con el servicio. Revisa tu conexión.', 'error')
    expect(avisarMock).toHaveBeenCalledWith('Unidades mezcladas', 'error')
  })

  it('muestra la tabla con su cálculo de origen y la trazabilidad', async () => {
    prepararBackend()
    renderReportes()
    expect(await screen.findByText('Cuartos frios')).toBeTruthy()
    expect(screen.getAllByText('#40').length).toBeGreaterThan(0)
    expect(screen.getByText(/GHG Protocol · versión 2026/)).toBeTruthy()
  })

  it('cambia el tipo de gráfica sin volver a consultar', async () => {
    prepararBackend()
    renderReportes()
    await screen.findByText('2,5 t CO₂e')
    const tipo = screen.getByRole('combobox', { name: 'Tipo de gráfica: Evolución de emisiones' })
    const consultas = estadisticasMock.mock.calls.length
    fireEvent.change(tipo, { target: { value: 'dona' } })
    expect((tipo as HTMLSelectElement).value).toBe('dona')
    expect(estadisticasMock.mock.calls.length).toBe(consultas)
  })

  it('arma la consulta de opciones con sede y periodos', () => {
    expect(consultaOpciones(7)).toBe('organizacionId=7')
    expect(consultaOpciones(7, { sedeId: null, periodoIds: [] })).toBe('organizacionId=7')
    expect(consultaOpciones(7, { sedeId: 2, periodoIds: [11, 10] })).toBe('organizacionId=7&sedeId=2&periodoIds=10%2C11')
  })

  it('arma la consulta solo con los filtros activos', () => {
    expect(
      consultaEstadisticas({
        organizacionId: 7,
        sedeId: null,
        periodoIds: [11, 10],
        alcanceIds: [],
        fuenteIds: [],
        actividadOperativaIds: [3],
        categoriaEmisionIds: [],
      }),
    ).toBe('organizacionId=7&periodoIds=10%2C11&actividadOperativaIds=3')
  })
})
