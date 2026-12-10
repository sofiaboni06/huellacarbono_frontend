import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import AsistenteCalculo from '../src/pages/Calculos/components/AsistenteCalculo'

const listarOrganizacionesHidricas = vi.fn()
const opcionesCalculoHidrico = vi.fn()
const opcionesDatosHidricos = vi.fn()
const calcularHidrico = vi.fn()
const persistirRegistroHidrico = vi.fn()
const buscarProductosCatalogo = vi.fn()
const rechazarDatoHidrico = vi.fn()

vi.mock('../src/services/hidricosService', async () => {
  const actual = await vi.importActual<typeof import('../src/services/hidricosService')>(
    '../src/services/hidricosService',
  )
  return {
    ...actual,
    listarOrganizacionesHidricas: (...args: unknown[]) => listarOrganizacionesHidricas(...args),
    opcionesCalculoHidrico: (...args: unknown[]) => opcionesCalculoHidrico(...args),
    opcionesDatosHidricos: (...args: unknown[]) => opcionesDatosHidricos(...args),
    calcularHidrico: (...args: unknown[]) => calcularHidrico(...args),
    persistirRegistroHidrico: (...args: unknown[]) => persistirRegistroHidrico(...args),
    buscarProductosCatalogo: (...args: unknown[]) => buscarProductosCatalogo(...args),
    rechazarDatoHidrico: (...args: unknown[]) => rechazarDatoHidrico(...args),
  }
})

vi.mock('../src/context/PerfilContext', () => ({
  usePerfil: () => ({ puede: () => false }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeEach(() => {
  listarOrganizacionesHidricas.mockResolvedValue([
    {
      id: '1',
      nombre: 'SENA',
      nombreCorto: 'SENA',
      nit: '1',
      tipo: 'INSTITUCION_EDUCATIVA',
      sectorEconomico: '',
      correo: '',
      telefono: '',
      direccion: '',
      departamentoId: '1',
      departamentoNombre: '',
      municipioId: '1',
      municipioNombre: '',
      representanteNombre: '',
      representanteTipoDocumento: '',
      representanteNumeroDocumento: '',
      representanteCorreo: '',
      representanteTelefono: '',
      estado: 'activo',
      sedesActivas: 1,
    },
  ])
  opcionesCalculoHidrico.mockResolvedValue({
    periodos: [
      {
        id: '10',
        nombre: '2026-I',
        fechaInicio: '2026-01-01',
        fechaFin: '2026-06-30',
        estado: 'ABIERTO',
      },
    ],
    sedes: [{ id: '20', nombre: 'Sede Principal', codigo: 'SP' }],
    versiones: [
      {
        id: '30',
        numeroVersion: '1.0',
        metodologiaId: '3',
        metodologiaNombre: 'Water Footprint Network',
        fechaInicioVigencia: '2020-01-01',
        fechaFinVigencia: null,
      },
    ],
  })
  opcionesDatosHidricos.mockResolvedValue({
    periodos: [],
    actividades: [
      {
        id: '40',
        nombre: 'Cultivo de cafe',
        procesoId: '5',
        sedeId: '20',
        sedeNombre: 'Sede Principal',
      },
    ],
    unidades: [
      { id: '1', codigo: 'UM-HA', simbolo: 'ha', nombre: 'Hectárea', magnitud: 'Área' },
      { id: '2', codigo: 'UM-M3', simbolo: 'm³', nombre: 'Metro cúbico', magnitud: 'Volumen' },
    ],
    contaminantes: [{ id: '1', codigo: 'DQO', nombre: 'DQO' }],
    componentes: [
      { id: '1', codigo: 'VERDE', nombre: 'Verde' },
      { id: '2', codigo: 'AZUL', nombre: 'Azul' },
      { id: '3', codigo: 'GRIS', nombre: 'Gris' },
    ],
  })
  buscarProductosCatalogo.mockResolvedValue([])
  persistirRegistroHidrico.mockResolvedValue('99')
  calcularHidrico.mockResolvedValue({
    id: '100',
    organizacionId: '1',
    organizacionNombre: 'SENA',
    sedeId: '20',
    sedeNombre: 'Sede Principal',
    ambito: 'SEDE',
    periodoId: '10',
    periodoNombre: '2026-I',
    versionId: '30',
    metodologiaNombre: 'Water Footprint Network',
    numeroVersion: '1.0',
    estado: 'CALCULADO',
    unidadResultadoSimbolo: 'm³',
    versionMotor: 'hidrica-1.0.0',
    totalHuella: '7200',
    totalConsumoFisico: '7200',
    totalVerde: '7200',
    totalAzul: '0',
    totalGris: '0',
    totalIndirecto: '0',
    porcentajeVerde: 100,
    porcentajeAzul: 0,
    observacion: null,
    fechaCalculo: '2026-03-09T00:00:00.000Z',
    resultados: [],
  })
})

function renderizar() {
  return render(<AsistenteCalculo tipo="hidrica" />)
}

function pulsar(nombre: RegExp | string) {
  fireEvent.click(screen.getByRole('button', { name: nombre }))
}

async function completarPaso1() {
  await screen.findByRole('option', { name: 'SENA' })
  fireEvent.change(screen.getByLabelText('Organización'), { target: { value: '1' } })
  await screen.findByRole('option', { name: '2026-I' })
  fireEvent.change(screen.getByLabelText('Periodo de medición'), { target: { value: '10' } })
  fireEvent.change(screen.getByLabelText('Sede'), { target: { value: '20' } })
  fireEvent.change(screen.getByLabelText('Versión metodológica'), {
    target: { value: '30' },
  })
  pulsar(/Siguiente/)
}

function pasoActivo() {
  return document.querySelector('.cal-paso.activo .cal-paso-etiqueta')?.textContent
}

describe('Asistente de huella hídrica', () => {
  it('conserva sus tres pasos', async () => {
    renderizar()
    await screen.findByLabelText('Organización')
    const pasos = within(screen.getByRole('list', { name: 'Progreso del cálculo' })).getAllByRole(
      'listitem',
    )
    expect(pasos.map((paso) => paso.querySelector('.cal-paso-etiqueta')?.textContent)).toEqual([
      'Datos básicos',
      'Consumo',
      'Resultados',
    ])
    expect(pasoActivo()).toBe('Datos básicos')
  })

  it('paso 1: exige organización, periodo, sede y versión', async () => {
    renderizar()
    await screen.findByLabelText('Organización')
    pulsar(/Siguiente/)
    expect(screen.getByText('Selecciona una organización.')).toBeTruthy()
    expect(screen.getByText('Selecciona un periodo de medición.')).toBeTruthy()
    expect(screen.getByText('Selecciona una sede.')).toBeTruthy()
    expect(screen.getByText('Selecciona una versión metodológica hídrica.')).toBeTruthy()
    expect(pasoActivo()).toBe('Datos básicos')
  })

  it('paso 2: monta formularios Meble sin consumos ficticios', async () => {
    renderizar()
    await completarPaso1()
    expect(pasoActivo()).toBe('Consumo')
    expect(await screen.findByText('Registro de datos')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Agua verde/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Agua azul/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Agua gris/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Productos/i })).toBeTruthy()
    expect(screen.queryByLabelText('Agua potable')).toBeNull()
  })

  it('paso 2: no calcula sin registros persistidos', async () => {
    renderizar()
    await completarPaso1()
    await screen.findByText('Registro de datos')
    pulsar(/Calcular huella hídrica/)
    expect(await screen.findByText('Registra al menos un dato hídrico antes de calcular.')).toBeTruthy()
    expect(calcularHidrico).not.toHaveBeenCalled()
    expect(pasoActivo()).toBe('Consumo')
  })

  it('permite volver al paso anterior y reiniciar', async () => {
    renderizar()
    await completarPaso1()
    await screen.findByText('Registro de datos')
    pulsar(/Anterior/)
    expect(pasoActivo()).toBe('Datos básicos')
    pulsar(/Reiniciar formulario|Cancelar/)
    expect((screen.getByLabelText('Organización') as HTMLSelectElement).value).toBe('')
  })
})
