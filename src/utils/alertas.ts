import Swal from 'sweetalert2'
import '../styles/alertas.css'

export type TipoAviso = 'exito' | 'error' | 'aviso' | 'info'

const ICONO: Record<TipoAviso, 'success' | 'error' | 'warning' | 'info'> = {
  exito: 'success',
  error: 'error',
  aviso: 'warning',
  info: 'info',
}

/**
 * Mientras una alerta grande (modal) está abierta, los toasts esperan:
 * SweetAlert2 solo muestra un popup a la vez y un toast taparía el modal.
 */
let modalPendiente: Promise<unknown> | null = null

function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatear(valor: string | number | null | undefined, decimales = 2): string {
  const numero = Number(valor)
  if (valor === null || valor === undefined || valor === '' || !Number.isFinite(numero)) {
    return String(valor ?? '')
  }
  return numero.toLocaleString('es-CO', { maximumFractionDigits: decimales })
}

/** Deduce el tipo de un mensaje libre cuando quien llama no lo indica. */
export function deducirTipo(mensaje: string): TipoAviso {
  const texto = mensaje.trim().toLowerCase()
  if (/\bpero\b/.test(texto)) return 'aviso'
  if (/^(no |ningún |ninguno |error|falta|faltan|revisa)/.test(texto)) return 'error'
  return 'exito'
}

const Toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  showCloseButton: true,
  timer: 4200,
  timerProgressBar: true,
  customClass: {
    popup: 'hv-toast',
    title: 'hv-toast-titulo',
    timerProgressBar: 'hv-toast-barra',
    closeButton: 'hv-toast-cerrar',
  },
  didOpen: (toast) => {
    toast.addEventListener('mouseenter', Swal.stopTimer)
    toast.addEventListener('mouseleave', Swal.resumeTimer)
  },
})

/** Toast discreto en la esquina superior derecha. */
export function mostrarToast(mensaje: string, tipo: TipoAviso = deducirTipo(mensaje)): void {
  const lanzar = () => {
    void Toast.fire({
      icon: ICONO[tipo],
      title: mensaje,
      customClass: {
        popup: `hv-toast hv-toast--${tipo}`,
        title: 'hv-toast-titulo',
        timerProgressBar: 'hv-toast-barra',
        closeButton: 'hv-toast-cerrar',
      },
    })
  }
  if (modalPendiente) {
    void modalPendiente.then(lanzar)
    return
  }
  lanzar()
}

export type DecisionNuevoCalculo = 'limpiar' | 'mantener' | 'cancelar'

/** Confirma quitar todos los registros hídricos de la captura actual. */
export async function confirmarLimpiarRegistrosHidricos(cantidad: number): Promise<boolean> {
  const registros = cantidad === 1 ? '1 registro' : `${cantidad} registros`
  const promesa = Swal.fire({
    icon: 'warning',
    title: 'Quitar todos los registros',
    html: `<p class="hv-nuevo-texto">Vas a quitar <b>${registros}</b> de esta captura.<br>
      Podrás volver a cargar verde, azul, gris o productos desde cero.</p>
      <p class="hv-nuevo-nota">La organización, sede, periodo y metodología se conservan.</p>`,
    showCancelButton: true,
    confirmButtonText: 'Sí, quitar todos',
    cancelButtonText: 'Cancelar',
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    showClass: { popup: 'hv-swal-entra' },
    hideClass: { popup: 'hv-swal-sale' },
    customClass: {
      popup: 'hv-swal',
      title: 'hv-swal-titulo',
      htmlContainer: 'hv-swal-cuerpo',
      actions: 'hv-swal-acciones',
      confirmButton: 'hv-swal-boton hv-swal-boton--peligro',
      cancelButton: 'hv-swal-boton hv-swal-boton--texto',
    },
  })
  const registro: Promise<unknown> = promesa.finally(() => {
    if (modalPendiente === registro) modalPendiente = null
  })
  modalPendiente = registro
  const resultado = await promesa
  return resultado.isConfirmed
}

/** Confirma reiniciar todo el asistente hídrico (alcance + registros). */
export async function confirmarEmpezarCalculoHidricoNuevo(cantidad: number): Promise<boolean> {
  const registros =
    cantidad === 0
      ? 'No hay registros cargados todavía.'
      : `Tienes <b>${cantidad === 1 ? '1 registro' : `${cantidad} registros`}</b> en esta captura.`
  const promesa = Swal.fire({
    icon: 'question',
    title: 'Empezar un cálculo nuevo',
    html: `<p class="hv-nuevo-texto">${registros}<br>
      ¿Quieres volver al paso 1 y elegir otra vez organización, sede, periodo y metodología?</p>
      <p class="hv-nuevo-nota">Los registros de esta captura se quitarán de la pantalla.</p>`,
    showCancelButton: true,
    confirmButtonText: 'Sí, empezar de nuevo',
    cancelButtonText: 'Cancelar',
    reverseButtons: true,
    focusConfirm: true,
    buttonsStyling: false,
    showClass: { popup: 'hv-swal-entra' },
    hideClass: { popup: 'hv-swal-sale' },
    customClass: {
      popup: 'hv-swal',
      title: 'hv-swal-titulo',
      htmlContainer: 'hv-swal-cuerpo',
      actions: 'hv-swal-acciones',
      confirmButton: 'hv-swal-boton',
      cancelButton: 'hv-swal-boton hv-swal-boton--texto',
    },
  })
  const registro: Promise<unknown> = promesa.finally(() => {
    if (modalPendiente === registro) modalPendiente = null
  })
  modalPendiente = registro
  const resultado = await promesa
  return resultado.isConfirmed
}

/**
 * Pregunta qué hacer con los registros del periodo al iniciar un cálculo nuevo.
 * El cálculo anterior siempre queda en el historial.
 */
export async function confirmarNuevoCalculo(datos: {
  cantidad: number
  periodo?: string
}): Promise<DecisionNuevoCalculo> {
  const periodo = datos.periodo ? ` del periodo «${escapar(datos.periodo)}»` : ''
  const registros = datos.cantidad === 1 ? '1 registro' : `${datos.cantidad} registros`
  const promesa = Swal.fire({
    icon: 'question',
    title: 'Iniciar un cálculo nuevo',
    html: `<p class="hv-nuevo-texto">Tienes <b>${registros}</b>${periodo} de datos de actividad.<br>
      ¿Quieres empezar de cero?</p>
      <p class="hv-nuevo-nota">El cálculo que acabas de hacer queda guardado en el historial.</p>`,
    showDenyButton: true,
    showCancelButton: true,
    confirmButtonText: 'Sí, empezar de cero',
    denyButtonText: 'Mantener registros',
    cancelButtonText: 'Cancelar',
    reverseButtons: true,
    focusConfirm: true,
    buttonsStyling: false,
    showClass: { popup: 'hv-swal-entra' },
    hideClass: { popup: 'hv-swal-sale' },
    customClass: {
      popup: 'hv-swal',
      title: 'hv-swal-titulo',
      htmlContainer: 'hv-swal-cuerpo',
      actions: 'hv-swal-acciones',
      confirmButton: 'hv-swal-boton',
      denyButton: 'hv-swal-boton hv-swal-boton--suave',
      cancelButton: 'hv-swal-boton hv-swal-boton--texto',
    },
  })
  const registro: Promise<unknown> = promesa.finally(() => {
    if (modalPendiente === registro) modalPendiente = null
  })
  modalPendiente = registro
  const resultado = await promesa
  if (resultado.isConfirmed) return 'limpiar'
  if (resultado.isDenied) return 'mantener'
  return 'cancelar'
}

export interface DatosAlertaHuella {
  /** Total en la unidad de resultado (normalmente kg CO₂e). */
  total: string | null
  unidad: string
  toneladas: string | null
  organizacion?: string
  periodo?: string
  /** Nota opcional (por ejemplo, la intensidad que no se pudo calcular). */
  nota?: string
}

/** Alerta grande y vistosa al terminar el cálculo de la huella de carbono. */
export function alertaHuellaCalculada(datos: DatosAlertaHuella): Promise<unknown> {
  const unidad = datos.unidad || 'kg CO₂e'
  const contexto = [datos.organizacion, datos.periodo].filter(Boolean).map((t) => escapar(String(t))).join(' · ')

  const cuerpo = datos.total
    ? `
      <div class="hv-huella">
        ${contexto ? `<p class="hv-huella-contexto">${contexto}</p>` : ''}
        <p class="hv-huella-etiqueta">Tu huella de carbono es</p>
        <p class="hv-huella-valor">${escapar(formatear(datos.total))}<span>${escapar(unidad)}</span></p>
        ${
          datos.toneladas
            ? `<p class="hv-huella-ton">≈ ${escapar(formatear(datos.toneladas, 3))} toneladas de CO₂e</p>`
            : ''
        }
        ${datos.nota ? `<p class="hv-huella-nota">${escapar(datos.nota.trim())}</p>` : ''}
      </div>`
    : `
      <div class="hv-huella">
        ${contexto ? `<p class="hv-huella-contexto">${contexto}</p>` : ''}
        <p class="hv-huella-etiqueta">El cálculo se guardó. Revisa las filas que no entraron en la suma.</p>
        ${datos.nota ? `<p class="hv-huella-nota">${escapar(datos.nota.trim())}</p>` : ''}
      </div>`

  const promesa = Swal.fire({
    icon: 'success',
    title: '¡Huella calculada!',
    html: cuerpo,
    confirmButtonText: 'Ver resultados',
    showClass: { popup: 'hv-swal-entra' },
    hideClass: { popup: 'hv-swal-sale' },
    customClass: {
      popup: 'hv-swal',
      title: 'hv-swal-titulo',
      htmlContainer: 'hv-swal-cuerpo',
      confirmButton: 'hv-swal-boton',
    },
    buttonsStyling: false,
    focusConfirm: true,
  })
  const registro: Promise<unknown> = promesa.finally(() => {
    if (modalPendiente === registro) modalPendiente = null
  })
  modalPendiente = registro
  return promesa
}
