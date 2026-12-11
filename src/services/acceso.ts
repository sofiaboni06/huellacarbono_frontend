export const PERMISOS_CATALOGO = [
  'tipo_agua.ver',
  'componente_hidrico.ver',
  'alcance_emision.ver',
  'metodologia.ver',
  'factor_emision.ver',
  'parametro_hidrico.ver',
  'producto_hidrico.ver',
  'asistente_lexico.ver',
] as const

/** Código que abre cada vista de gestión. El resto de la app no tiene permiso en la API. */
const CODIGO_POR_RUTA: { prefijo: string; codigo: string | readonly string[] }[] = [
  {
    prefijo: '/calculos',
    codigo: [
      'calculo_carbono.ver',
      'calculo_carbono.crear',
      'calculo_hidrico.ver',
      'calculo_hidrico.crear',
    ],
  },
  { prefijo: '/asistente', codigo: ['calculo_carbono.ver', 'calculo_carbono.crear'] },
  { prefijo: '/reportes', codigo: 'calculo_carbono.ver' },
  { prefijo: '/mis-reportes', codigo: ['calculo_carbono.ver', 'calculo_hidrico.ver'] },
  { prefijo: '/datos-actividad', codigo: 'dato_actividad.ver' },
  { prefijo: '/gestion/usuarios', codigo: 'usuario.ver' },
  { prefijo: '/gestion/centros', codigo: 'centro.ver' },
  { prefijo: '/gestion/perfiles', codigo: 'rol.ver' },
  { prefijo: '/gestion/roles-permisos', codigo: 'rol.ver' },
  { prefijo: '/gestion/organizaciones', codigo: 'organizacion.ver' },
  { prefijo: '/gestion/catalogos', codigo: PERMISOS_CATALOGO },
  { prefijo: '/gestion/unidades-medida', codigo: 'unidad_medida.ver' },
]

function cubre(permisos: string[], codigo: string | readonly string[]) {
  const lista = typeof codigo === 'string' ? [codigo] : codigo
  return lista.some((item) => permisos.includes(item))
}

export function tienePermiso(permisos: string[], codigo: string): boolean {
  return permisos.includes(codigo)
}

/** `null` si la ruta no está limitada por un permiso del rol. */
export function codigoDeRuta(pathname: string): string | readonly string[] | null {
  const vista = CODIGO_POR_RUTA.find(
    (item) => pathname === item.prefijo || pathname.startsWith(`${item.prefijo}/`),
  )
  return vista?.codigo ?? null
}

export function puedeEntrar(permisos: string[], codigo: string | readonly string[] | null) {
  if (!codigo) return true
  return cubre(permisos, codigo)
}

/** El administrador de la plataforma no opera la calculadora ni sus datos. */
export function esAdminGeneral(rol: string) {
  return rol === 'ADMINISTRADOR'
}

const RUTAS_OPERACION = ['/calculos', '/asistente', '/reportes', '/mis-reportes', '/datos-actividad']

/** Procedimiento, historial, reportes y datos de actividad. */
export function esRutaDeOperacion(pathname: string) {
  return RUTAS_OPERACION.some((ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`))
}

/** Primera vista de gestión que el rol puede abrir. */
export function destinoGestion(permisos: string[]): string {
  const vista = CODIGO_POR_RUTA.find(
    (item) => item.prefijo.startsWith('/gestion') && cubre(permisos, item.codigo),
  )
  return vista?.prefijo ?? '/inicio'
}
