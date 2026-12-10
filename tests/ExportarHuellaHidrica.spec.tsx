// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ExportarHuellaHidrica from '../src/pages/Calculos/components/hidrica/ExportarHuellaHidrica'
import type { RegistroDatoHidrico } from '../src/types/hidricos'
import type { CalculoHidrico } from '../src/types/hidricosCalculo'

afterEach(cleanup)

const resultado: CalculoHidrico = {
  id: '1',
  organizacionId: '1',
  organizacionNombre: 'SENA',
  sedeId: '2',
  sedeNombre: 'CPTI',
  ambito: 'SEDE',
  periodoId: '3',
  periodoNombre: '2026-I',
  versionId: '4',
  metodologiaNombre: 'Water Footprint Network',
  numeroVersion: '1.0',
  estado: 'CALCULADO',
  unidadResultadoSimbolo: 'm³',
  versionMotor: 'hidrico-1.0.0',
  totalHuella: '30',
  totalConsumoFisico: '30',
  totalVerde: '10',
  totalAzul: '20',
  totalGris: '0',
  totalIndirecto: '0',
  porcentajeVerde: 33.33,
  porcentajeAzul: 66.67,
  observacion: null,
  fechaCalculo: '2026-12-09T10:00:00Z',
  resultados: [
    {
      id: 'l1',
      modalidad: 'DIRECTO',
      componenteCodigo: 'VERDE',
      componenteNombre: 'Agua verde',
      actividadNombre: 'Cultivo',
      productoNombre: null,
      valor: '10',
      unidadSimbolo: 'm³',
      formula: 'V = área × ET verde',
      fuenteMetodologica: 'Water Footprint Network',
    },
    {
      id: 'l2',
      modalidad: 'DIRECTO',
      componenteCodigo: 'AZUL',
      componenteNombre: 'Agua azul',
      actividadNombre: 'Cultivo',
      productoNombre: null,
      valor: '20',
      unidadSimbolo: 'm³',
      formula: 'HH azul = captación − retorno',
      fuenteMetodologica: 'Water Footprint Network',
    },
  ],
}

const registros: RegistroDatoHidrico[] = [
  {
    id: 'r1',
    tipo: 'verde',
    estado: 'validado',
    fechaRegistro: '2026-12-01',
    cultivo: 'Café',
    areaCultivada: 100,
    unidadArea: 'm²',
    et0: 5,
    kc: 0.8,
    precipitacionEfectiva: 2,
    evapotranspiracionVerde: 2,
    cicloProductivo: '2026-I',
  },
  {
    id: 'r2',
    tipo: 'azul',
    estado: 'validado',
    fechaRegistro: '2026-12-01',
    actividad: 'Cultivo',
    origenAgua: 'Río',
    volumenCaptado: 30,
    unidadVolumen: 'm³',
    evaporacion: 2,
    cantidadIncorporada: 8,
    volumenRetornado: 10,
    cuencaOrigen: 'Cuenca',
    lugarDescarga: 'Río',
    fecha: '2026-12-09',
  },
]

describe('ExportarHuellaHidrica', () => {
  it('abre el listado de opciones y permite cambiar el contenido y el formato', () => {
    render(
      <ExportarHuellaHidrica
        resultado={resultado}
        registros={registros}
        organizacionNombre="SENA"
        sedeNombre="CPTI"
        periodoNombre="2026-I"
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Exportar Huella Hídrica/i }))
    const dialogo = screen.getByRole('dialog', { name: /Exportar Huella Hídrica/i })
    expect(dialogo).toBeTruthy()

    const azul = screen.getByRole('checkbox', { name: /Huella azul/i }) as HTMLInputElement
    expect(azul.checked).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: /Solo agua verde/i }))
    expect(azul.checked).toBe(false)

    fireEvent.click(screen.getByRole('radio', { name: /Excel/i }))
    expect(screen.getByRole('button', { name: /Descargar Excel/i })).toBeTruthy()
  })
})
