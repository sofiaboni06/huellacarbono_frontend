// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ResultadosCalculoHidrico from '../src/pages/Calculos/components/hidrica/ResultadosCalculoHidrico'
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
  totalHuella: '100',
  totalConsumoFisico: '60',
  totalVerde: '10',
  totalAzul: '50',
  totalGris: '30',
  totalIndirecto: '10',
  porcentajeVerde: 10,
  porcentajeAzul: 50,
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
      fuenteMetodologica: 'Water Footprint Network',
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
      fuenteMetodologica: 'Water Footprint Network',
    },
    {
      id: 'l3',
      modalidad: 'INDIRECTO',
      componenteCodigo: 'TOTAL',
      componenteNombre: 'Producto',
      actividadNombre: 'Cultivo de café',
      productoNombre: 'Café tostado',
      valor: '10',
      unidadSimbolo: 'm³',
      formula: 'HH producto = cantidad × factor',
      fuenteMetodologica: 'Mekonnen & Hoekstra',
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
    volumenCaptado: 60,
    unidadVolumen: 'm³',
    evaporacion: 2,
    cantidadIncorporada: 8,
    volumenRetornado: 10,
    cuencaOrigen: 'Cuenca',
    lugarDescarga: 'Río',
    fecha: '2026-12-09',
  },
]

describe('ResultadosCalculoHidrico', () => {
  it('muestra el resumen y permite navegar a desglose, trazabilidad y estado', () => {
    render(
      <ResultadosCalculoHidrico
        resultado={resultado}
        registros={registros}
        organizacionNombre="SENA"
        sedeNombre="CPTI"
        periodoNombre="2026-I"
      />,
    )

    expect(screen.getByText('Resultado de tu cálculo')).toBeTruthy()
    expect(screen.getByRole('tabpanel', { name: 'Resumen' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Desglose/i }))
    expect(screen.getByText('Resultados directos')).toBeTruthy()
    expect(screen.getByText('Resultados indirectos')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Trazabilidad/i }))
    expect(screen.getAllByText('Fórmula aplicada').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /Estado/i }))
    expect(screen.getByRole('heading', { name: 'Calculado' })).toBeTruthy()
  })
})
