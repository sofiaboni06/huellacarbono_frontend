import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import PanelLexico from '../src/pages/Gestion/Catalogos/lexico/PanelLexico'
import type { ReporteImportacionLexico } from '../src/services/asistenteLexicoService'

const mocks = vi.hoisted(() => ({
  listarOpcionesLexico: vi.fn(),
  listarNoReconocidos: vi.fn(),
  resolverNoReconocido: vi.fn(),
  descartarNoReconocido: vi.fn(),
  listarTerminos: vi.fn(),
  importarLexicoCsv: vi.fn(),
}))

vi.mock('../src/services/asistenteLexicoService', async (original) => ({
  ...(await original<typeof import('../src/services/asistenteLexicoService')>()),
  ...mocks,
}))
vi.mock('../src/context/PerfilContext', () => ({ usePerfil: () => ({ puede: () => true }) }))

const OPCIONES = {
  fuentes: ['electricidad', 'vehiculos'],
  entidades: ['hogar', 'empresa', 'organizacion', 'proyecto'],
  confianzas: ['alta', 'media'],
}

const PENDIENTE = { id: 7, texto: 'tenemos una tele grande', tipoEntidad: 'hogar', veces: 3, estado: 'PENDIENTE', terminoId: null }

beforeEach(() => {
  mocks.listarOpcionesLexico.mockResolvedValue(OPCIONES)
  mocks.listarNoReconocidos.mockResolvedValue({ items: [PENDIENTE], total: 1, ultimaPagina: 1 })
  mocks.resolverNoReconocido.mockResolvedValue(undefined)
  mocks.listarTerminos.mockResolvedValue({ items: [], total: 0, ultimaPagina: 1 })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Léxico de la guía (administración)', () => {
  it('muestra los textos por resolver y los convierte en una palabra del léxico', async () => {
    render(<PanelLexico />)

    expect(await screen.findByText('tenemos una tele grande')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Agregar al léxico' }))
    const palabra = await screen.findByLabelText(/Palabra o frase/)
    fireEvent.change(palabra, { target: { value: 'tele' } })
    fireEvent.change(screen.getByLabelText(/Fuente que sugiere/), { target: { value: 'electricidad' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(mocks.resolverNoReconocido).toHaveBeenCalledWith(7, {
        termino: 'tele',
        fuente: 'electricidad',
        entidades: ['hogar'],
        confianza: 'alta',
      }),
    )
  })

  it('descarta un texto sin valor', async () => {
    mocks.descartarNoReconocido.mockResolvedValue(undefined)
    render(<PanelLexico />)
    await screen.findByText('tenemos una tele grande')

    fireEvent.click(screen.getByRole('button', { name: 'Descartar texto' }))

    await waitFor(() => expect(mocks.descartarNoReconocido).toHaveBeenCalledWith(7))
  })

  it('revisa un CSV antes de guardarlo y solo agrega al confirmar', async () => {
    const revision: ReporteImportacionLexico = {
      aplicada: false,
      totalFilas: 2,
      insertados: 0,
      porInsertar: 1,
      duplicados: 0,
      rechazados: 1,
      filas: [
        { linea: 2, termino: 'zumbador', fuente: 'electricidad', entidades: 'todas', confianza: 'alta', accion: 'INSERTAR', mensaje: null },
        { linea: 3, termino: 'raro', fuente: 'planeta', entidades: 'todas', confianza: 'alta', accion: 'RECHAZADO', mensaje: 'La fuente «planeta» no existe' },
      ],
    }
    mocks.importarLexicoCsv.mockResolvedValueOnce(revision).mockResolvedValueOnce({ ...revision, aplicada: true, insertados: 1 })
    render(<PanelLexico />)
    await screen.findByText('tenemos una tele grande')

    fireEvent.click(screen.getByRole('button', { name: 'Importar CSV' }))
    const csv = 'termino,fuente,entidades,confianza\nzumbador,electricidad,todas,alta\nraro,planeta,todas,alta'
    fireEvent.change(await screen.findByLabelText(/pega el contenido/), { target: { value: csv } })

    expect((screen.getByRole('button', { name: 'Agregar términos' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Revisar archivo' }))

    expect(await screen.findByText('La fuente «planeta» no existe')).toBeTruthy()
    expect(mocks.importarLexicoCsv).toHaveBeenLastCalledWith(csv, { aplicar: false, archivo: undefined })

    fireEvent.click(screen.getByRole('button', { name: 'Agregar 1 términos' }))
    await waitFor(() => expect(mocks.importarLexicoCsv).toHaveBeenLastCalledWith(csv, { aplicar: true, archivo: undefined }))
    expect(await screen.findByText('Importación aplicada')).toBeTruthy()
  })
})
