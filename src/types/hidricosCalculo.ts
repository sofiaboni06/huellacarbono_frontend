/** Tipos del resultado y opciones del motor de cálculo hídrico (API). */

export interface PeriodoHidrico {
  id: string
  nombre: string
  fechaInicio: string
  fechaFin: string
  estado: string
}

export interface SedeHidrica {
  id: string
  nombre: string
  codigo: string
}

export interface VersionHidrica {
  id: string
  numeroVersion: string
  metodologiaId: string
  metodologiaNombre: string
  fechaInicioVigencia: string | null
  fechaFinVigencia: string | null
}

export interface ResultadoHidricoLinea {
  id: string
  modalidad: 'DIRECTO' | 'INDIRECTO' | string
  componenteCodigo: string | null
  componenteNombre: string | null
  actividadNombre: string | null
  productoNombre: string | null
  valor: string
  unidadSimbolo: string | null
  formula: string | null
  fuenteMetodologica: string | null
}

export interface CalculoHidrico {
  id: string
  organizacionId: string
  organizacionNombre: string
  sedeId: string | null
  sedeNombre: string | null
  ambito: 'SEDE' | 'ORGANIZACION' | string
  periodoId: string
  periodoNombre: string
  versionId: string
  metodologiaNombre: string
  numeroVersion: string
  estado: string
  unidadResultadoSimbolo: string | null
  versionMotor: string | null
  totalHuella: string | null
  totalConsumoFisico: string | null
  totalVerde: string | null
  totalAzul: string | null
  totalGris: string | null
  totalIndirecto: string | null
  porcentajeVerde: number | null
  porcentajeAzul: number | null
  observacion: string | null
  fechaCalculo: string | null
  resultados: ResultadoHidricoLinea[]
}

export interface ActividadHidrica {
  id: string
  nombre: string
  procesoId: string
  sedeId: string | null
  sedeNombre: string | null
}

export interface UnidadHidrica {
  id: string
  codigo: string
  simbolo: string
  nombre: string
  magnitud: string
}

export interface ContaminanteHidrico {
  id: string
  codigo: string
  nombre: string
}

export interface ComponenteHidricoOpcion {
  id: string
  codigo: string
  nombre: string
}

export interface CriterioCalidadOpcion {
  id: string
  contaminanteId: string
  cuerpoReceptor: string
  concentracionMaxima: number
  concentracionNatural: number
  unidadSimbolo: string | null
  fuente: string
  fechaCriterio: string | null
}

export interface OpcionesDatosHidricos {
  periodos: PeriodoHidrico[]
  actividades: ActividadHidrica[]
  unidades: UnidadHidrica[]
  contaminantes: ContaminanteHidrico[]
  componentes: ComponenteHidricoOpcion[]
  criteriosCalidad: CriterioCalidadOpcion[]
}
