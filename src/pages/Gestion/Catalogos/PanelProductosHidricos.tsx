import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Layers, Pencil, Plus, Power } from 'lucide-react'
import Button from '../../../components/common/Button'
import Modal from '../../../components/common/Modal'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../context/PerfilContext'
import {
  CATEGORIAS_PRODUCTO_HIDRICO,
  guardarFactorProducto,
  guardarProductoHidrico,
  listarFactoresProducto,
  listarProductosHidricos,
  listarUnidadesFactorProducto,
} from '../../../services/catalogosService'
import type {
  EstadoAprobacionFactor,
  FactorProductoCatalogo,
  FactorProductoFormulario,
  OpcionReferencia,
  ProductoHidricoCatalogo,
  ProductoHidricoFormulario,
} from '../../../services/catalogosService'

const PRODUCTO_VACIO: ProductoHidricoFormulario = {
  codigo: '',
  nombre: '',
  categoria: 'ALIMENTO',
  descripcion: '',
  estado: 'activo',
}

const FACTOR_VACIO: FactorProductoFormulario = {
  unidadFuncionalId: '',
  unidadFactorId: '',
  factorVerde: '',
  factorAzul: '',
  factorGris: '',
  factorTotal: '',
  paisProduccion: '',
  region: '',
  sistemaProductivo: '',
  anioReferencia: '',
  fuenteBibliografica: '',
  metodologia: '',
  fechaInicioVigencia: '',
  fechaFinVigencia: '',
  estadoAprobacion: 'APROBADO',
  esReferenciaGlobal: false,
  estado: 'activo',
}

const APROBACION: Record<EstadoAprobacionFactor, string> = {
  BORRADOR: 'Borrador',
  PENDIENTE: 'Pendiente',
  APROBADO: 'Aprobado',
  RECHAZADO: 'Rechazado',
}

const COMPONENTES = [
  { campo: 'factorTotal', etiqueta: 'Total' },
  { campo: 'factorVerde', etiqueta: 'Verde' },
  { campo: 'factorAzul', etiqueta: 'Azul' },
  { campo: 'factorGris', etiqueta: 'Gris' },
] as const

const DECIMAL = /^(?:0|[1-9]\d{0,13})(?:[.,]\d{1,10})?$/

function etiquetaCategoria(valor: string) {
  return CATEGORIAS_PRODUCTO_HIDRICO.find((item) => item.valor === valor)?.etiqueta ?? valor
}

function validarFactor(datos: FactorProductoFormulario): string | null {
  const valores = COMPONENTES.map(({ campo }) => datos[campo].trim()).filter(Boolean)
  if (valores.length === 0) return 'Registra al menos un factor (total, verde, azul o gris). Deja vacío lo que no esté disponible.'
  if (valores.some((valor) => !DECIMAL.test(valor))) return 'Los factores deben ser números positivos, sin separador de miles.'
  if (datos.anioReferencia.trim() && !/^\d{4}$/.test(datos.anioReferencia.trim())) return 'El año de referencia debe tener cuatro dígitos.'
  if (datos.fechaFinVigencia && datos.fechaFinVigencia < datos.fechaInicioVigencia) return 'El fin de vigencia no puede ser anterior al inicio.'
  return null
}

export default function PanelProductosHidricos() {
  const avisar = useAviso()
  const { puede } = usePerfil()
  const puedeCrearProducto = puede('producto_hidrico.crear')
  const puedeEditarProducto = puede('producto_hidrico.editar')
  const puedeVerFactores = puede('factor_hidrico_producto.ver')
  const puedeCrearFactor = puede('factor_hidrico_producto.crear')
  const puedeEditarFactor = puede('factor_hidrico_producto.editar')
  const [productos, setProductos] = useState<ProductoHidricoCatalogo[]>([])
  const [seleccion, setSeleccion] = useState<ProductoHidricoCatalogo | null>(null)
  const [factores, setFactores] = useState<FactorProductoCatalogo[]>([])
  const [unidades, setUnidades] = useState<OpcionReferencia[]>([])
  const [busqueda, setBusqueda] = useState('')
  const [cargando, setCargando] = useState(true)
  const [modalProducto, setModalProducto] = useState(false)
  const [productoEdicion, setProductoEdicion] = useState<ProductoHidricoCatalogo | null>(null)
  const [productoDatos, setProductoDatos] = useState<ProductoHidricoFormulario>(PRODUCTO_VACIO)
  const [modalFactor, setModalFactor] = useState(false)
  const [factorEdicion, setFactorEdicion] = useState<FactorProductoCatalogo | null>(null)
  const [factorDatos, setFactorDatos] = useState<FactorProductoFormulario>(FACTOR_VACIO)
  const [factorError, setFactorError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function recargar() {
    try {
      const lista = await listarProductosHidricos()
      setProductos(lista)
      setSeleccion((actual) => lista.find((item) => item.id === actual?.id) ?? lista[0] ?? null)
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No fue posible cargar los productos.', 'error')
    } finally {
      setCargando(false)
    }
  }

  async function recargarFactores(productoId: string) {
    setFactores(await listarFactoresProducto(productoId))
  }

  useEffect(() => {
    void recargar()
    if (puedeVerFactores) {
      void listarUnidadesFactorProducto()
        .then(setUnidades)
        .catch((error: unknown) => avisar(error instanceof Error ? error.message : 'No fue posible cargar las unidades.', 'error'))
    }
  }, [])

  useEffect(() => {
    if (!seleccion || !puedeVerFactores) {
      setFactores([])
      return
    }
    let vivo = true
    void listarFactoresProducto(seleccion.id)
      .then((lista) => {
        if (vivo) setFactores(lista)
      })
      .catch((error: unknown) => {
        if (vivo) avisar(error instanceof Error ? error.message : 'No fue posible cargar los factores.', 'error')
      })
    return () => {
      vivo = false
    }
  }, [seleccion, puedeVerFactores, avisar])

  const termino = busqueda.trim().toLocaleLowerCase()
  const visibles = termino
    ? productos.filter((item) => `${item.nombre} ${item.codigo}`.toLocaleLowerCase().includes(termino))
    : productos

  function abrirProducto(producto: ProductoHidricoCatalogo | null) {
    setProductoEdicion(producto)
    setProductoDatos(
      producto
        ? {
            codigo: producto.codigo,
            nombre: producto.nombre,
            categoria: producto.categoria,
            descripcion: producto.descripcion,
            estado: producto.estado,
          }
        : PRODUCTO_VACIO,
    )
    setModalProducto(true)
  }

  async function guardarProducto(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    try {
      const guardado = await guardarProductoHidrico(productoDatos, productoEdicion?.id)
      avisar(productoEdicion ? 'Producto actualizado.' : 'Producto creado. Ahora agrega su factor hídrico.')
      setModalProducto(false)
      if (!productoEdicion) setSeleccion(guardado)
      await recargar()
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'No se pudo guardar el producto.', 'error')
    } finally {
      setEnviando(false)
    }
  }

  function cambiarEstadoProducto(producto: ProductoHidricoCatalogo) {
    void guardarProductoHidrico({ ...producto, estado: producto.estado === 'activo' ? 'inactivo' : 'activo' }, producto.id)
      .then(async () => {
        avisar('Producto actualizado.')
        await recargar()
      })
      .catch((error: unknown) => avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error'))
  }

  function abrirFactor(factor: FactorProductoCatalogo | null) {
    setFactorEdicion(factor)
    setFactorError('')
    if (factor) {
      const { id: _id, productoHidricoId: _p, unidadFuncionalSimbolo: _uf, unidadFactorSimbolo: _ufa, ...datos } = factor
      setFactorDatos(datos)
    } else {
      setFactorDatos({
        ...FACTOR_VACIO,
        unidadFuncionalId: unidades.find((item) => item.simbolo === 'kg')?.id ?? '',
        unidadFactorId: unidades.find((item) => item.simbolo === 'L')?.id ?? '',
      })
    }
    setModalFactor(true)
  }

  function cambiarFactor<K extends keyof FactorProductoFormulario>(campo: K, valor: FactorProductoFormulario[K]) {
    setFactorDatos((previo) => ({ ...previo, [campo]: valor }))
    setFactorError('')
  }

  async function guardarFactor(evento: FormEvent) {
    evento.preventDefault()
    if (!seleccion) return
    const fallo = validarFactor(factorDatos)
    if (fallo) {
      setFactorError(fallo)
      return
    }
    setEnviando(true)
    try {
      await guardarFactorProducto(seleccion.id, factorDatos, factorEdicion?.id)
      avisar(factorEdicion ? 'Factor actualizado.' : 'Factor creado.')
      setModalFactor(false)
      await recargarFactores(seleccion.id)
    } catch (error) {
      setFactorError(error instanceof Error ? error.message : 'No se pudo guardar el factor.')
    } finally {
      setEnviando(false)
    }
  }

  function cambiarEstadoFactor(factor: FactorProductoCatalogo) {
    if (!seleccion) return
    void guardarFactorProducto(seleccion.id, { ...factor, estado: factor.estado === 'activo' ? 'inactivo' : 'activo' }, factor.id)
      .then(async () => {
        avisar('Factor actualizado.')
        await recargarFactores(seleccion.id)
      })
      .catch((error: unknown) => avisar(error instanceof Error ? error.message : 'No se pudo cambiar el estado.', 'error'))
  }

  const unidadesMasa = unidades.filter((item) => ['Masa', 'Volumen', 'Producción'].includes(item.magnitud ?? ''))
  const unidadesVolumen = unidades.filter((item) => item.magnitud === 'Volumen')

  return (
    <>
      <p className="cat-ayuda">
        Productos que una organización compra o consume (arroz, café, papel) y su factor de agua por unidad. Es lo que aparece al buscar un producto en la huella hídrica.
      </p>
      <p className="cat-nota">
        En la calculadora solo cuentan los factores activos, aprobados y vigentes en la fecha del dato. Un producto sin factor así queda pendiente.
      </p>
      <div className="cat-cabecera">
        <label className="gst-filtro">
          <span>Buscar</span>
          <input className="vst-input" value={busqueda} placeholder="Arroz, café…" onChange={(evento) => setBusqueda(evento.target.value)} />
        </label>
        {puedeCrearProducto ? (
          <Button onClick={() => abrirProducto(null)}>
            <Plus size={16} />
            Nuevo producto
          </Button>
        ) : null}
      </div>
      <section className="vst-tarjeta gst-tabla-tarjeta">
        {cargando ? (
          <div className="gst-cargando" role="status">Cargando…</div>
        ) : visibles.length === 0 ? (
          <div className="gst-vacio"><p>{productos.length ? 'Ningún producto coincide con la búsqueda.' : 'Todavía no hay productos hídricos.'}</p></div>
        ) : (
          <div className="gst-tabla-envoltura">
            <table className="gst-tabla">
              <thead>
                <tr>
                  <th scope="col">Producto</th>
                  <th scope="col">Categoría</th>
                  <th scope="col">Presentación</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((producto) => (
                  <tr
                    key={producto.id}
                    className={[
                      seleccion?.id === producto.id ? 'cat-fila-activa' : '',
                      producto.estado === 'inactivo' ? 'gst-fila--inactiva' : '',
                    ].join(' ')}
                  >
                    <td>
                      <b>{producto.nombre}</b>
                      <div className="gst-correo">{producto.codigo}</div>
                    </td>
                    <td>{etiquetaCategoria(producto.categoria)}</td>
                    <td>{producto.descripcion || '—'}</td>
                    <td>
                      <span className={`gst-estado gst-estado--${producto.estado}`}>
                        {producto.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <span className="gst-acciones">
                        {puedeVerFactores ? (
                          <button type="button" className="gst-accion" aria-label={`Ver factores de ${producto.nombre}`} onClick={() => setSeleccion(producto)}>
                            <Layers size={15} />
                          </button>
                        ) : null}
                        {puedeEditarProducto ? (
                          <>
                            <button type="button" className="gst-accion" aria-label={`Editar ${producto.nombre}`} onClick={() => abrirProducto(producto)}>
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className={`gst-accion ${producto.estado === 'activo' ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                              aria-label={producto.estado === 'activo' ? `Desactivar ${producto.nombre}` : `Activar ${producto.nombre}`}
                              onClick={() => cambiarEstadoProducto(producto)}
                            >
                              <Power size={15} />
                            </button>
                          </>
                        ) : null}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {seleccion && puedeVerFactores ? (
        <section className="vst-tarjeta gst-tabla-tarjeta cat-bloque">
          <div className="cat-cabecera">
            <h2>Factores hídricos de {seleccion.nombre}</h2>
            {puedeCrearFactor ? (
              <Button onClick={() => abrirFactor(null)} disabled={seleccion.estado === 'inactivo'}>
                <Plus size={16} />
                Nuevo factor
              </Button>
            ) : null}
          </div>
          {factores.length === 0 ? (
            <div className="gst-vacio"><p>Este producto no tiene factores. Sin factor aprobado no se puede calcular su huella.</p></div>
          ) : (
            <div className="gst-tabla-envoltura">
              <table className="gst-tabla">
                <thead>
                  <tr>
                    <th scope="col">Factor</th>
                    <th scope="col">Origen</th>
                    <th scope="col">Fuente</th>
                    <th scope="col">Vigencia</th>
                    <th scope="col">Aprobación</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {factores.map((factor) => {
                    const unidad = `${factor.unidadFactorSimbolo}/${factor.unidadFuncionalSimbolo}`
                    const componentes = COMPONENTES.filter(({ campo }) => factor[campo])
                    return (
                      <tr key={factor.id} className={factor.estado === 'inactivo' ? 'gst-fila--inactiva' : ''}>
                        <td>
                          {componentes.map(({ campo, etiqueta }) => (
                            <div key={campo}>
                              {etiqueta}: <b>{factor[campo]}</b> {unidad}
                            </div>
                          ))}
                        </td>
                        <td>
                          {[factor.paisProduccion, factor.region].filter(Boolean).join(' · ') || '—'}
                          {factor.esReferenciaGlobal ? <div className="gst-correo">Referencia global</div> : null}
                        </td>
                        <td>
                          {factor.fuenteBibliografica}
                          {factor.anioReferencia ? <div className="gst-correo">Año {factor.anioReferencia}</div> : null}
                        </td>
                        <td>{factor.fechaInicioVigencia}{factor.fechaFinVigencia ? ` – ${factor.fechaFinVigencia}` : ' – abierta'}</td>
                        <td>
                          <span className={`gst-estado gst-estado--${factor.estadoAprobacion === 'APROBADO' ? 'activo' : 'inactivo'}`}>
                            {APROBACION[factor.estadoAprobacion]}
                          </span>
                        </td>
                        <td>
                          <span className={`gst-estado gst-estado--${factor.estado}`}>
                            {factor.estado === 'activo' ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td>
                          {puedeEditarFactor ? (
                            <span className="gst-acciones">
                              <button type="button" className="gst-accion" aria-label="Editar factor" onClick={() => abrirFactor(factor)}>
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className={`gst-accion ${factor.estado === 'activo' ? 'gst-accion--apagar' : 'gst-accion--encender'}`}
                                aria-label={factor.estado === 'activo' ? 'Desactivar factor' : 'Activar factor'}
                                onClick={() => cambiarEstadoFactor(factor)}
                              >
                                <Power size={15} />
                              </button>
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      <Modal abierto={modalProducto} titulo={productoEdicion ? 'Editar producto' : 'Nuevo producto hídrico'} onCerrar={() => setModalProducto(false)} ancho="600px">
        <form className="gst-modal" onSubmit={guardarProducto}>
          <div className="gst-rejilla">
            <div className="vst-campo gst-ancha">
              <label htmlFor="ph-nombre">Nombre *</label>
              <input id="ph-nombre" className="vst-input" value={productoDatos.nombre} placeholder="Arroz blanco" maxLength={150} onChange={(evento) => setProductoDatos((previo) => ({ ...previo, nombre: evento.target.value }))} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="ph-codigo">Código *</label>
              <input id="ph-codigo" className="vst-input" value={productoDatos.codigo} placeholder="ARROZ-BLANCO" maxLength={50} onChange={(evento) => setProductoDatos((previo) => ({ ...previo, codigo: evento.target.value.toUpperCase() }))} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="ph-categoria">Categoría *</label>
              <select id="ph-categoria" className="vst-select" value={productoDatos.categoria} onChange={(evento) => setProductoDatos((previo) => ({ ...previo, categoria: evento.target.value as ProductoHidricoFormulario['categoria'] }))}>
                {CATEGORIAS_PRODUCTO_HIDRICO.map((item) => (
                  <option key={item.valor} value={item.valor}>{item.etiqueta}</option>
                ))}
              </select>
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="ph-desc">Presentación o descripción</label>
              <textarea id="ph-desc" className="vst-input" rows={2} value={productoDatos.descripcion} placeholder="Bulto de 50 kg, a granel…" onChange={(evento) => setProductoDatos((previo) => ({ ...previo, descripcion: evento.target.value }))} />
              <small>Es lo que se muestra junto al nombre al buscar el producto.</small>
            </div>
            {productoEdicion ? (
              <div className="vst-campo">
                <label htmlFor="ph-estado">Estado</label>
                <select id="ph-estado" className="vst-select" value={productoDatos.estado} onChange={(evento) => setProductoDatos((previo) => ({ ...previo, estado: evento.target.value as ProductoHidricoFormulario['estado'] }))}>
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            ) : null}
          </div>
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setModalProducto(false)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </form>
      </Modal>

      <Modal abierto={modalFactor} titulo={factorEdicion ? 'Editar factor hídrico' : `Nuevo factor para ${seleccion?.nombre ?? ''}`} onCerrar={() => setModalFactor(false)} ancho="720px">
        <form className="gst-modal" onSubmit={guardarFactor} noValidate>
          <div className="gst-rejilla">
            <div className="vst-campo">
              <label htmlFor="fp-unidad-funcional">Por cada *</label>
              <select id="fp-unidad-funcional" className="vst-select" value={factorDatos.unidadFuncionalId} onChange={(evento) => cambiarFactor('unidadFuncionalId', evento.target.value)} required>
                <option value="">Selecciona</option>
                {unidadesMasa.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre} ({item.simbolo})</option>
                ))}
              </select>
              <small>Unidad en que se compra el producto, normalmente kg.</small>
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-unidad-factor">Agua expresada en *</label>
              <select id="fp-unidad-factor" className="vst-select" value={factorDatos.unidadFactorId} onChange={(evento) => cambiarFactor('unidadFactorId', evento.target.value)} required>
                <option value="">Selecciona</option>
                {unidadesVolumen.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre} ({item.simbolo})</option>
                ))}
              </select>
              <small>Litros o metros cúbicos de agua.</small>
            </div>
            {COMPONENTES.map(({ campo, etiqueta }) => (
              <div className="vst-campo" key={campo}>
                <label htmlFor={`fp-${campo}`}>Factor {etiqueta.toLowerCase()}</label>
                <input id={`fp-${campo}`} className="vst-input" inputMode="decimal" value={factorDatos[campo]} placeholder={campo === 'factorTotal' ? '2497' : 'No disponible'} onChange={(evento) => cambiarFactor(campo, evento.target.value)} />
              </div>
            ))}
            <div className="vst-campo gst-ancha">
              <small>Llena al menos uno. Si la fuente solo trae el total, deja verde, azul y gris vacíos; no pongas cero.</small>
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-pais">País de producción</label>
              <input id="fp-pais" className="vst-input" value={factorDatos.paisProduccion} placeholder="Colombia" maxLength={100} onChange={(evento) => cambiarFactor('paisProduccion', evento.target.value)} />
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-region">Región</label>
              <input id="fp-region" className="vst-input" value={factorDatos.region} placeholder="Tolima" maxLength={150} onChange={(evento) => cambiarFactor('region', evento.target.value)} />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="fp-fuente">Fuente bibliográfica *</label>
              <input id="fp-fuente" className="vst-input" value={factorDatos.fuenteBibliografica} placeholder="Mekonnen & Hoekstra (2011), Water Footprint Network" maxLength={255} onChange={(evento) => cambiarFactor('fuenteBibliografica', evento.target.value)} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-anio">Año de referencia</label>
              <input id="fp-anio" className="vst-input" inputMode="numeric" value={factorDatos.anioReferencia} placeholder="2011" maxLength={4} onChange={(evento) => cambiarFactor('anioReferencia', evento.target.value)} />
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-sistema">Sistema productivo</label>
              <input id="fp-sistema" className="vst-input" value={factorDatos.sistemaProductivo} placeholder="Riego, secano…" maxLength={150} onChange={(evento) => cambiarFactor('sistemaProductivo', evento.target.value)} />
            </div>
            <div className="vst-campo gst-ancha">
              <label htmlFor="fp-metodologia">Metodología</label>
              <input id="fp-metodologia" className="vst-input" value={factorDatos.metodologia} placeholder="WFN" maxLength={150} onChange={(evento) => cambiarFactor('metodologia', evento.target.value)} />
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-inicio">Inicio de vigencia *</label>
              <input id="fp-inicio" className="vst-input" type="date" value={factorDatos.fechaInicioVigencia} onChange={(evento) => cambiarFactor('fechaInicioVigencia', evento.target.value)} required />
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-fin">Fin de vigencia</label>
              <input id="fp-fin" className="vst-input" type="date" value={factorDatos.fechaFinVigencia} onChange={(evento) => cambiarFactor('fechaFinVigencia', evento.target.value)} />
            </div>
            <div className="vst-campo">
              <label htmlFor="fp-aprobacion">Aprobación</label>
              <select id="fp-aprobacion" className="vst-select" value={factorDatos.estadoAprobacion} onChange={(evento) => cambiarFactor('estadoAprobacion', evento.target.value as EstadoAprobacionFactor)}>
                {Object.entries(APROBACION).map(([valor, etiqueta]) => (
                  <option key={valor} value={valor}>{etiqueta}</option>
                ))}
              </select>
              <small>Solo los aprobados se usan en el cálculo.</small>
            </div>
            {factorEdicion ? (
              <div className="vst-campo">
                <label htmlFor="fp-estado">Estado</label>
                <select id="fp-estado" className="vst-select" value={factorDatos.estado} onChange={(evento) => cambiarFactor('estado', evento.target.value as FactorProductoFormulario['estado'])}>
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            ) : null}
            <label className="vst-campo gst-ancha">
              <span>
                <input type="checkbox" checked={factorDatos.esReferenciaGlobal} onChange={(evento) => cambiarFactor('esReferenciaGlobal', evento.target.checked)} />{' '}
                Es un promedio mundial (se usa solo si no hay un factor del país o la región)
              </span>
            </label>
          </div>
          {factorError ? <p className="cat-nota" role="alert">{factorError}</p> : null}
          <div className="gst-modal-pie">
            <Button variante="contorno" onClick={() => setModalFactor(false)} disabled={enviando}>Cancelar</Button>
            <Button type="submit" disabled={enviando || !factorDatos.unidadFuncionalId || !factorDatos.unidadFactorId || !factorDatos.fuenteBibliografica.trim() || !factorDatos.fechaInicioVigencia}>
              {enviando ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
