import { describe, expect, it } from 'vitest'
import {
  construirInformeHidrico,
  crearOpcionesExportacion,
} from '../src/pages/Calculos/informeHidrico'
import { crearExcelHidrico } from '../src/utils/excelHidrico'
import type { CalculoHidrico } from '../src/types/hidricosCalculo'
import type { RegistroDatoHidrico } from '../src/types/hidricos'

const resultado: CalculoHidrico = {
  id: '1',
  organizacionId: '1',
  organizacionNombre: 'Servicio Nacional de Aprendizaje',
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
  totalHuella: '60',
  totalConsumoFisico: '40',
  totalVerde: '10',
  totalAzul: '30',
  totalGris: '20',
  totalIndirecto: '0',
  porcentajeVerde: 25,
  porcentajeAzul: 75,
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
      valor: '30',
      unidadSimbolo: 'm³',
      formula: 'HH azul = captación − retorno',
      fuenteMetodologica: 'Water Footprint Network',
    },
    {
      id: 'l3',
      modalidad: 'INDIRECTO',
      componenteCodigo: 'TOTAL',
      componenteNombre: 'Producto',
      actividadNombre: 'Cultivo',
      productoNombre: 'Café tostado',
      valor: '20',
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
    tipo: 'producto',
    estado: 'validado',
    fechaRegistro: '2026-12-01',
    productoId: 'p1',
    producto: 'Café tostado',
    categoria: 'Agrícola',
    presentacion: '1 kg',
    cantidad: 10,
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

describe('crearExcelHidrico', () => {
  it('genera las hojas, los datos y el gráfico de barras', async () => {
    const modelo = construirInformeHidrico(resultado, registros, {}, crearOpcionesExportacion())
    const libro = await crearExcelHidrico(modelo).text()
    for (const hoja of ['Resumen', 'Gráficas', 'Desglose', 'Trazabilidad', 'Metodología']) {
      expect(libro).toContain(`ss:Name="${hoja}"`)
    }
    expect(libro).toContain('Servicio Nacional de Aprendizaje')
    expect(libro).toContain('Café tostado')
    expect(libro).toContain('barraVerde')
    expect(libro).toContain('barraAzul')
  })
})
