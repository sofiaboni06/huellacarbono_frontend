import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { DatosProducto, RegistroProducto, ProductoCatalogoHidrico } from '../../../../types/hidricos'
import CampoHidrico from './CampoHidrico'
import './hidrica.css'

// Simulación del catálogo que vendría de tu base de datos o integración SOFIA
const CATALOGO_SIMULADO: ProductoCatalogoHidrico[] = [
  {
    id: 'fertilizante-npk',
    producto: 'Fertilizante NPK',
    categoria: 'Insumo Agrícola',
    presentacion: 'Bulto 50 kg',
    unidad: 'bulto',
    paisOrigen: 'Colombia',
    regionProcedencia: 'Antioquia',
    factor: { id: 'f-01', valor: '1200', unidadEntrada: 'bulto', unidadSalida: 'L', fuente: 'Estudio ICA', region: 'Colombia', referencia: '2024' }
  },
  {
    id: 'empaque-fique',
    producto: 'Empaque de Fique',
    categoria: 'Empaque',
    presentacion: 'Unidad',
    unidad: 'unidad',
    paisOrigen: 'Colombia',
    regionProcedencia: 'Cauca',
    factor: { id: 'f-02', valor: '50', unidadEntrada: 'unidad', unidadSalida: 'L', fuente: 'Huella Hídrica Textil', region: 'Colombia', referencia: '2023' }
  }
]

interface Props {
  initialValue?: RegistroProducto
  onSubmit: (datos: DatosProducto) => void
  onCancel?: () => void
}

type Valores = {
  productoId: string
  cantidad: string
}
type ClaveValor = keyof Valores

const VACIO: Valores = { productoId: '', cantidad: '' }

export default function FormularioProducto({ initialValue, onSubmit, onCancel }: Props) {
  const [valores, setValores] = useState<Valores>(VACIO)
  const [errores, setErrores] = useState<Partial<Record<ClaveValor, string>>>({})
  
  // Producto seleccionado del catálogo
  const productoSeleccionado = CATALOGO_SIMULADO.find(p => p.id === valores.productoId)

  useEffect(() => {
    setValores(initialValue ? {
      productoId: initialValue.productoId,
      cantidad: String(initialValue.cantidad),
    } : VACIO)
    setErrores({})
  }, [initialValue])

  function cambiar(campo: ClaveValor, valor: string) {
    setValores((actual) => ({ ...actual, [campo]: valor }))
    setErrores((actual) => ({ ...actual, [campo]: undefined }))
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const fallos: Partial<Record<ClaveValor, string>> = {}
    
    if (!valores.productoId) fallos.productoId = 'Selecciona un producto del catálogo.'
    if (!valores.cantidad.trim()) fallos.cantidad = 'Este campo es obligatorio.'
    else if (!Number.isFinite(Number(valores.cantidad)) || Number(valores.cantidad) <= 0) fallos.cantidad = 'Ingresa una cantidad mayor a 0.'

    setErrores(fallos)
    if (Object.keys(fallos).length) return
    
    // Al enviar, extraemos todos los datos del producto seleccionado
    if (productoSeleccionado) {
      onSubmit({
        tipo: 'producto',
        productoId: productoSeleccionado.id,
        producto: productoSeleccionado.producto,
        categoria: productoSeleccionado.categoria,
        presentacion: productoSeleccionado.presentacion,
        cantidad: Number(valores.cantidad),
        unidad: productoSeleccionado.unidad,
        paisOrigen: productoSeleccionado.paisOrigen,
        regionProcedencia: productoSeleccionado.regionProcedencia,
        factor: productoSeleccionado.factor,
      })
    }
  }

  return (
    <form className="hidrica-formulario" aria-label="Formulario de productos" onSubmit={enviar} noValidate>
      <CampoHidrico id="producto-buscar" etiqueta="Buscar producto" obligatorio={false} pista="Filtro para encontrar el insumo o materia prima en el catálogo." ayuda="Busca por nombre o categoría en el catálogo recibido.">
        <div className="hidrica-busqueda">
          <input id="producto-buscar" placeholder="Ej: Fertilizante" />
          <button type="button" className="hidrica-boton hidrica-boton--secundario">Buscar</button>
        </div>
      </CampoHidrico>

      <CampoHidrico id="producto-seleccion" etiqueta="Producto y presentación" pista="Selecciona la opción exacta que te arroje el catálogo." error={errores.productoId}>
        <select id="producto-seleccion" value={valores.productoId} onChange={(e) => cambiar('productoId', e.target.value)} aria-invalid={Boolean(errores.productoId)}>
          <option value="" disabled>Selecciona un producto del catálogo</option>
          {CATALOGO_SIMULADO.map(p => (
            <option key={p.id} value={p.id}>{p.producto} ({p.presentacion})</option>
          ))}
        </select>
      </CampoHidrico>

      <CampoHidrico id="producto-cantidad" etiqueta="Cantidad" pista="Número de unidades o peso del insumo utilizado en el período." error={errores.cantidad}>
        <div className="hidrica-input-unidad">
          <input id="producto-cantidad" type="number" min="0.01" step="any" value={valores.cantidad} onChange={(e) => cambiar('cantidad', e.target.value)} aria-invalid={Boolean(errores.cantidad)} />
          <div className="hidrica-unidad-bloqueada">{productoSeleccionado ? productoSeleccionado.unidad : 'Unidad'}</div>
        </div>
      </CampoHidrico>

      {/* Mostramos un resumen del factor si ya se seleccionó un producto */}
      {productoSeleccionado && (
        <div className="hidrica-producto-detalle">
          <dl>
            <div>
              <dt>Categoría</dt>
              <dd>{productoSeleccionado.categoria}</dd>
            </div>
            <div>
              <dt>Origen</dt>
              <dd>{productoSeleccionado.regionProcedencia} - {productoSeleccionado.paisOrigen}</dd>
            </div>
          </dl>
          {productoSeleccionado.factor && (
            <div className="hidrica-factor">
              <span>Factor de huella: <strong>{productoSeleccionado.factor.valor} {productoSeleccionado.factor.unidadSalida} / {productoSeleccionado.factor.unidadEntrada}</strong></span>
              <small>Fuente: {productoSeleccionado.factor.fuente} ({productoSeleccionado.factor.referencia})</small>
            </div>
          )}
        </div>
      )}

      <div className="hidrica-acciones">
        {onCancel ? <button type="button" className="hidrica-boton hidrica-boton--secundario" onClick={onCancel}>Cancelar edición</button> : null}
        <button type="submit" className="hidrica-boton hidrica-boton--primario">{initialValue ? 'Guardar cambios' : 'Agregar producto'}</button>
      </div>
    </form>
  )
}