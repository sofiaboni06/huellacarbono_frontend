import { api } from './api'
import { MODULOS } from './datosDemo'
import { obtenerPerfil } from './perfilesService'
import type { Accion, MatrizPermisos, PermisoAccion } from './tipos'

const ACCIONES: Accion[] = ['consultar', 'crear', 'editar', 'eliminar']

export interface PresetPermisos {
  id: string
  name: string
  description: string
  codes: string[]
}

/** Qué código de la API enciende cada casilla. Las que no están no se pueden guardar. */
const CODIGOS: Record<string, Partial<Record<Accion, string>>> = {
  usuarios: { consultar: 'usuario.ver', crear: 'usuario.crear', editar: 'usuario.editar' },
  perfiles: { consultar: 'rol.ver', crear: 'rol.crear', editar: 'rol.editar' },
  organizaciones: {
    consultar: 'organizacion.ver',
    crear: 'organizacion.crear',
    editar: 'organizacion.editar',
  },
  sedes: { consultar: 'sede.ver', crear: 'sede.crear', editar: 'sede.editar' },
  procesos: { consultar: 'proceso.ver', crear: 'proceso.crear', editar: 'proceso.editar' },
  actividades: { consultar: 'actividad.ver', crear: 'actividad.crear', editar: 'actividad.editar' },
  periodos: { consultar: 'periodo.ver', crear: 'periodo.crear', editar: 'periodo.editar' },
  alcances: {
    consultar: 'alcance_emision.ver',
    crear: 'alcance_emision.crear',
    editar: 'alcance_emision.editar',
  },
  metodologias: {
    consultar: 'metodologia.ver',
    crear: 'metodologia.crear',
    editar: 'metodologia.editar',
  },
  calculo: { consultar: 'calculo_carbono.ver', crear: 'calculo_carbono.crear' },
  papeles: {
    consultar: 'dato_actividad_carbono.ver',
    crear: 'dato_actividad_carbono.crear',
    editar: 'dato_actividad_carbono.editar',
  },
  datos: {
    consultar: 'dato_actividad.ver',
    crear: 'dato_actividad.crear',
    editar: 'dato_actividad.editar',
    eliminar: 'dato_actividad.eliminar',
  },
  unidades: {
    consultar: 'unidad_medida.ver',
    crear: 'unidad_medida.crear',
    editar: 'unidad_medida.editar',
    eliminar: 'unidad_medida.eliminar',
  },
  factores: {
    consultar: 'factor_emision.ver',
    crear: 'factor_emision.crear',
    editar: 'factor_emision.editar',
  },
}

/** El administrador del centro reparte el trabajo del centro, no la administración general. */
const SOLO_PLATAFORMA = new Set([
  'usuario.ver',
  'usuario.crear',
  'usuario.editar',
  'rol.ver',
  'rol.crear',
  'rol.editar',
])

const cache = new Map<string, MatrizPermisos>()

function filaVacia(): PermisoAccion {
  return { consultar: false, crear: false, editar: false, eliminar: false }
}

export function matrizVacia(): MatrizPermisos {
  const salida: MatrizPermisos = {}
  for (const modulo of MODULOS) salida[modulo.id] = filaVacia()
  return salida
}

function clonarMatriz(matriz: MatrizPermisos): MatrizPermisos {
  const salida: MatrizPermisos = {}
  for (const modulo of MODULOS) {
    salida[modulo.id] = { ...(matriz[modulo.id] ?? filaVacia()) }
  }
  return salida
}

function desdeCodigos(codigos: string[]): MatrizPermisos {
  const matriz = matrizVacia()
  for (const modulo of MODULOS) {
    const mapa = CODIGOS[modulo.id]
    if (!mapa) continue
    for (const accion of ACCIONES) {
      const codigo = mapa[accion]
      matriz[modulo.id][accion] = codigo ? codigos.includes(codigo) : false
    }
  }
  return matriz
}

export async function cargarPermisos(perfilId: string): Promise<MatrizPermisos> {
  const perfil = await obtenerPerfil(perfilId)
  const matriz = desdeCodigos(perfil.permisos)
  cache.set(perfilId, matriz)
  return clonarMatriz(matriz)
}

export function permisosGuardados(perfilId: string): MatrizPermisos {
  return clonarMatriz(cache.get(perfilId) ?? matrizVacia())
}

export function accionGuardable(moduloId: string, accion: Accion, soloCentro = false): boolean {
  const codigo = CODIGOS[moduloId]?.[accion]
  if (!codigo) return false
  if (soloCentro && SOLO_PLATAFORMA.has(codigo)) return false
  return true
}

/** Enciende o apaga todas las casillas que comparten el mismo código. */
export function cambiarMatriz(
  matriz: MatrizPermisos,
  moduloId: string,
  accion: Accion,
  valor: boolean,
): MatrizPermisos {
  const codigo = CODIGOS[moduloId]?.[accion]
  const siguiente = clonarMatriz(matriz)
  if (!codigo) return siguiente

  for (const modulo of MODULOS) {
    const mapa = CODIGOS[modulo.id]
    if (!mapa) continue
    for (const item of ACCIONES) {
      if (mapa[item] === codigo) siguiente[modulo.id][item] = valor
    }
  }
  return siguiente
}

/** Marca solo las casillas que el servidor puede guardar. */
export function marcarMatriz(
  matriz: MatrizPermisos,
  valor: boolean,
  soloCentro = false,
): MatrizPermisos {
  const siguiente = clonarMatriz(matriz)
  for (const modulo of MODULOS) {
    for (const accion of ACCIONES) {
      siguiente[modulo.id][accion] = valor && accionGuardable(modulo.id, accion, soloCentro)
    }
  }
  return siguiente
}

/** Enciende las casillas cuyos códigos están en el preset (no apaga el resto). */
export function aplicarCodigos(
  matriz: MatrizPermisos,
  codes: string[],
  soloCentro = false,
): MatrizPermisos {
  const set = new Set(codes)
  const siguiente = clonarMatriz(matriz)
  for (const modulo of MODULOS) {
    const mapa = CODIGOS[modulo.id]
    if (!mapa) continue
    for (const accion of ACCIONES) {
      const codigo = mapa[accion]
      if (!codigo || !set.has(codigo)) continue
      if (!accionGuardable(modulo.id, accion, soloCentro)) continue
      siguiente[modulo.id][accion] = true
    }
  }
  return siguiente
}

/** True si la matriz ya tiene activos todos los códigos del preset que se pueden marcar. */
export function tieneCodigos(
  matriz: MatrizPermisos,
  codes: string[],
  soloCentro = false,
): boolean {
  const set = new Set(codes)
  for (const modulo of MODULOS) {
    const mapa = CODIGOS[modulo.id]
    if (!mapa) continue
    for (const accion of ACCIONES) {
      const codigo = mapa[accion]
      if (!codigo || !set.has(codigo)) continue
      if (!accionGuardable(modulo.id, accion, soloCentro)) continue
      if (!matriz[modulo.id]?.[accion]) return false
    }
  }
  return true
}

export async function listarPresetsPermisos(): Promise<PresetPermisos[]> {
  const respuesta = await api<{ data: { presets?: PresetPermisos[] } }>('/permissions')
  return Array.isArray(respuesta.data?.presets) ? respuesta.data.presets : []
}

function codigosDe(matriz: MatrizPermisos): string[] {
  const codes = new Set<string>()
  for (const modulo of MODULOS) {
    const mapa = CODIGOS[modulo.id]
    const fila = matriz[modulo.id]
    if (!mapa || !fila) continue
    for (const accion of ACCIONES) {
      const codigo = mapa[accion]
      if (codigo && fila[accion]) codes.add(codigo)
    }
  }
  return [...codes]
}

export async function guardarPermisos(perfilId: string, matriz: MatrizPermisos): Promise<MatrizPermisos> {
  await api(`/roles/${perfilId}/permissions`, {
    method: 'PUT',
    body: JSON.stringify({ codes: codigosDe(matriz) }),
  })
  return cargarPermisos(perfilId)
}

export function contarPermisos(
  matriz: MatrizPermisos,
  modulos: { id: string }[] = MODULOS,
): number {
  return modulos.reduce((total, modulo) => {
    const fila = matriz[modulo.id]
    if (!fila) return total
    return total + ACCIONES.reduce((suma, accion) => suma + (fila[accion] ? 1 : 0), 0)
  }, 0)
}
