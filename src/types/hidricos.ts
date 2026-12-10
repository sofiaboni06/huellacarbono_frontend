/** Contrato de captura de la interfaz. No representa un DTO de API. */
export type TipoRegistroHidrico = 'verde' | 'azul' | 'gris' | 'producto'
export type EstadoRegistroHidrico = 'pendiente' | 'validado'
export type UnidadAreaHidrica = 'm²' | 'ha'
export type UnidadVolumenHidrico = 'm³' | 'L'
export type UnidadConcentracionHidrica = 'mg/L' | 'µg/L'
export type UnidadRendimientoHidrico = 'kg/ha' | 't/ha'

export interface FactorProductoHidrico {
  id: string
  valor: string
  unidadEntrada: string
  unidadSalida: string
  fuente: string
  region: string
  referencia: string
}

/** Opción ya adaptada por el integrador desde el catálogo oficial disponible. */
export interface ProductoCatalogoHidrico {
  id: string
  producto: string
  categoria: string
  presentacion: string
  unidad: string
  paisOrigen: string
  regionProcedencia: string
  factor: FactorProductoHidrico | null
}

export interface RegistroBaseHidrico {
  id: string
  tipo: TipoRegistroHidrico
  estado: EstadoRegistroHidrico
  fechaRegistro: string
}

export interface RegistroVerde extends RegistroBaseHidrico {
  tipo: 'verde'
  cultivo: string
  areaCultivada: number
  unidadArea: UnidadAreaHidrica
  et0: number
  kc: number
  precipitacionEfectiva: number
  evapotranspiracionVerde: number
  cicloProductivo: string
  rendimiento?: number
  unidadRendimiento?: UnidadRendimientoHidrico
}

export interface RegistroAzul extends RegistroBaseHidrico {
  tipo: 'azul'
  actividad: string
  origenAgua: string
  volumenCaptado: number
  unidadVolumen: UnidadVolumenHidrico
  evaporacion: number
  cantidadIncorporada: number
  volumenRetornado: number
  cuencaOrigen: string
  lugarDescarga: string
  fecha: string
}

export interface RegistroGris extends RegistroBaseHidrico {
  tipo: 'gris'
  actividad: string
  cuerpoReceptor: string
  volumenVertimiento: number
  unidadVolumen: UnidadVolumenHidrico
  contaminante: string
  concentracion: number
  concentracionNatural: number
  criterioCalidadAmbiental: number
  unidadConcentracion: UnidadConcentracionHidrica
  fuenteDocumental: string
  soporteLaboratorio: File | null
  /** Criterio oficial del catálogo; si existe, el backend toma de él Cmax, Cnat y la fuente. */
  criterioCalidadId?: string | null
}

export interface RegistroProducto extends RegistroBaseHidrico {
  tipo: 'producto'
  productoId: string
  producto: string
  categoria: string
  presentacion: string
  cantidad: number
  unidad: string
  paisOrigen: string
  regionProcedencia: string
  factor: FactorProductoHidrico | null
}

export type RegistroDatoHidrico = RegistroVerde | RegistroAzul | RegistroGris | RegistroProducto

export type DatosVerde = Omit<RegistroVerde, 'id' | 'estado' | 'fechaRegistro'>
export type DatosAzul = Omit<RegistroAzul, 'id' | 'estado' | 'fechaRegistro'>
export type DatosGris = Omit<RegistroGris, 'id' | 'estado' | 'fechaRegistro'>
export type DatosProducto = Omit<RegistroProducto, 'id' | 'estado' | 'fechaRegistro'>
