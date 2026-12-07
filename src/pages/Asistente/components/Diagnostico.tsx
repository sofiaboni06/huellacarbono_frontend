import { useState } from 'react'
import { AlertCircle, ArrowRight, Check, ChevronDown, ClipboardList, Eye, Pencil, Undo2, X } from 'lucide-react'
import { infoEntidad } from '../motor/conocimiento'
import { CRITERIOS } from '../motor/reglas'
import type { Actor, Alcance, FuenteCandidata } from '../motor/tipos'
import type { EstadoAsistente } from '../useAsistente'
import { EtiquetaOrigen, IconoDeFuente, PildoraAlcance } from './comunes'

const ETIQUETA_ACTOR: Record<Actor, string> = {
  asistente: 'Asistente',
  reglas: 'Reglas',
  usuario: 'Tú',
}

function fechaHora(iso: string): string {
  const fecha = new Date(iso)
  return Number.isNaN(fecha.getTime())
    ? ''
    : fecha.toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

interface TarjetaProps {
  fuente: FuenteCandidata
  estado: EstadoAsistente
}

function TarjetaFuente({ fuente, estado }: TarjetaProps) {
  const [detalle, setDetalle] = useState(false)
  const [editando, setEditando] = useState(false)
  const [nota, setNota] = useState(fuente.descripcion)
  const descartada = fuente.estado === 'descartada'

  function guardarNota() {
    const limpia = nota.trim()
    estado.ajustar(fuente.id, { descripcion: limpia }, `Editó la descripción de «${fuente.nombre}».`)
    setEditando(false)
  }

  return (
    <article className={`asi-fuente asi-fuente--${fuente.estado}`}>
      <header>
        <span className="asi-fuente-icono" aria-hidden="true">
          <IconoDeFuente icono={fuente.icono} size={20} />
        </span>
        <div className="asi-fuente-titulo">
          <h4>{fuente.nombre}</h4>
          <div className="asi-fila-meta">
            <PildoraAlcance alcance={fuente.alcance} />
            <EtiquetaOrigen origen={fuente.origen} />
            {fuente.requiereConfirmacion && fuente.estado === 'sugerida' ? (
              <span className="asi-origen asi-origen--atencion">
                <AlertCircle size={12} aria-hidden="true" />
                Requiere tu confirmación
              </span>
            ) : null}
            {fuente.ajustada ? <span className="asi-origen">Ajustada por ti</span> : null}
          </div>
        </div>
      </header>

      {fuente.evidencia ? <p className="asi-evidencia">Detectado en tu texto: «{fuente.evidencia.trim()}»</p> : null}

      {editando ? (
        <div className="asi-editar">
          <label htmlFor={`nota-${fuente.id}`}>Tu descripción de esta fuente</label>
          <textarea
            id={`nota-${fuente.id}`}
            value={nota}
            onChange={(evento) => setNota(evento.target.value)}
            rows={3}
            maxLength={400}
          />
          <div className="asi-acciones">
            <button type="button" className="asi-boton" onClick={guardarNota}>
              Guardar
            </button>
            <button
              type="button"
              className="asi-boton asi-boton--texto"
              onClick={() => {
                setNota(fuente.descripcion)
                setEditando(false)
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <p className="asi-fuente-desc">{fuente.descripcion}</p>
      )}

      <p className="asi-fuente-razon">{fuente.razon}</p>

      {detalle ? (
        <div className="asi-detalle-fuente">
          <p>{fuente.explicacion}</p>
          <h5>Información que deberás reunir</h5>
          <ul>
            {fuente.datos.map((dato) => (
              <li key={dato}>{dato}</li>
            ))}
          </ul>
          <p className="asi-nota-motor">
            Unidades habituales: {fuente.unidades}. La unidad válida la define el factor de emisión del catálogo.
          </p>
        </div>
      ) : null}

      <footer>
        {descartada ? (
          <button
            type="button"
            className="asi-boton asi-boton--suave"
            onClick={() => estado.ajustar(fuente.id, { estado: 'sugerida' }, `Recuperó «${fuente.nombre}».`)}
          >
            <Undo2 size={15} aria-hidden="true" />
            Recuperar
          </button>
        ) : (
          <>
            {fuente.estado === 'sugerida' ? (
              <button
                type="button"
                className="asi-boton"
                onClick={() => estado.ajustar(fuente.id, { estado: 'confirmada' }, `Confirmó «${fuente.nombre}».`)}
              >
                <Check size={15} aria-hidden="true" />
                Confirmar
              </button>
            ) : (
              <button
                type="button"
                className="asi-boton asi-boton--suave"
                onClick={() => estado.ajustar(fuente.id, { estado: 'sugerida' }, `Volvió «${fuente.nombre}» a sugerida.`)}
              >
                <Undo2 size={15} aria-hidden="true" />
                Quitar confirmación
              </button>
            )}
            <button
              type="button"
              className="asi-boton asi-boton--texto"
              onClick={() => estado.ajustar(fuente.id, { estado: 'descartada' }, `Descartó «${fuente.nombre}».`)}
            >
              <X size={15} aria-hidden="true" />
              Descartar
            </button>
            <button type="button" className="asi-boton asi-boton--texto" onClick={() => setEditando((valor) => !valor)}>
              <Pencil size={14} aria-hidden="true" />
              Editar
            </button>
          </>
        )}
        <button
          type="button"
          className="asi-boton asi-boton--texto asi-boton--derecha"
          aria-expanded={detalle}
          onClick={() => setDetalle((valor) => !valor)}
        >
          <Eye size={15} aria-hidden="true" />
          {detalle ? 'Ocultar detalle' : 'Cómo se mide'}
        </button>
      </footer>
    </article>
  )
}

export default function Diagnostico({ estado }: { estado: EstadoAsistente }) {
  const { actual, derivados } = estado
  const [verDescartadas, setVerDescartadas] = useState(false)
  if (!actual || !derivados) return null

  const info = infoEntidad(actual.tipo)
  const { fuentes, resumen } = derivados
  const sugeridas = fuentes.filter((fuente) => fuente.estado === 'sugerida')
  const confirmadas = fuentes.filter((fuente) => fuente.estado === 'confirmada')
  const descartadas = fuentes.filter((fuente) => fuente.estado === 'descartada')
  const alcances: Alcance[] = [1, 2, 3]

  return (
    <div className="asi-diagnostico">
      <header className="asi-diag-cab">
        <p className="asi-eyebrow">{info.titulo}</p>
        <h2>Este es el panorama de {info.sujeto}</h2>
        <p className="asi-lead">
          Esto es lo que entendimos. Nada está decidido: confirma, descarta o ajusta cada fuente antes de preparar el
          inventario.
        </p>
        {actual.descripcion ? <blockquote>«{actual.descripcion}»</blockquote> : null}
      </header>

      <section className="asi-resumen" aria-label="Resumen por alcance">
        {alcances.map((alcance) => (
          <div key={alcance} className={`asi-resumen-item asi-resumen-item--${alcance}`}>
            <strong>{resumen.porAlcance[alcance]}</strong>
            <span>Alcance {alcance}</span>
            <small>{CRITERIOS[alcance]}</small>
          </div>
        ))}
        {resumen.sinAlcance > 0 ? (
          <div className="asi-resumen-item asi-resumen-item--ninguno">
            <strong>{resumen.sinAlcance}</strong>
            <span>Sin alcance definido</span>
            <small>Falta información para clasificarlas.</small>
          </div>
        ) : null}
      </section>

      {fuentes.length === 0 ? (
        <section className="asi-vacio">
          <ClipboardList size={26} aria-hidden="true" />
          <h3>Aún no hay fuentes identificadas</h3>
          <p>Vuelve a la conversación para contarnos qué actividades generan emisiones.</p>
        </section>
      ) : null}

      {sugeridas.length > 0 ? (
        <section className="asi-grupo" aria-labelledby="asi-g-sug">
          <div className="asi-grupo-cab">
            <h3 id="asi-g-sug">Sugeridas por el asistente · {sugeridas.length}</h3>
            <button type="button" className="asi-boton asi-boton--suave" onClick={estado.confirmarSugeridas}>
              <Check size={15} aria-hidden="true" />
              Confirmar todas las sugeridas
            </button>
          </div>
          <div className="asi-fuentes">
            {sugeridas.map((fuente) => (
              <TarjetaFuente key={fuente.id} fuente={fuente} estado={estado} />
            ))}
          </div>
        </section>
      ) : null}

      {confirmadas.length > 0 ? (
        <section className="asi-grupo" aria-labelledby="asi-g-conf">
          <div className="asi-grupo-cab">
            <h3 id="asi-g-conf">Confirmadas por ti · {confirmadas.length}</h3>
          </div>
          <div className="asi-fuentes">
            {confirmadas.map((fuente) => (
              <TarjetaFuente key={fuente.id} fuente={fuente} estado={estado} />
            ))}
          </div>
        </section>
      ) : null}

      {descartadas.length > 0 ? (
        <section className="asi-grupo asi-grupo--descartadas">
          <button
            type="button"
            className="asi-desplegar"
            aria-expanded={verDescartadas}
            onClick={() => setVerDescartadas((valor) => !valor)}
          >
            <ChevronDown size={16} aria-hidden="true" className={verDescartadas ? 'asi-girado' : ''} />
            Descartadas · {descartadas.length}
          </button>
          {verDescartadas ? (
            <div className="asi-fuentes">
              {descartadas.map((fuente) => (
                <TarjetaFuente key={fuente.id} fuente={fuente} estado={estado} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {resumen.pendientes.length > 0 ? (
        <section className="asi-pendientes" aria-labelledby="asi-pend">
          <h3 id="asi-pend">
            <AlertCircle size={18} aria-hidden="true" />
            Información que aún falta
          </h3>
          <ul>
            {resumen.pendientes.map((pendiente) => (
              <li key={`${pendiente.fuenteId}-${pendiente.texto}`}>
                <strong>{pendiente.fuente}:</strong> {pendiente.texto}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <details className="asi-bitacora">
        <summary>Trazabilidad: qué se decidió y quién · {actual.bitacora.length} eventos</summary>
        <ol>
          {[...actual.bitacora].reverse().map((evento, indice) => (
            <li key={`${evento.t}-${indice}`}>
              <span className={`asi-actor asi-actor--${evento.actor}`}>{ETIQUETA_ACTOR[evento.actor]}</span>
              <span>{evento.detalle}</span>
              <time dateTime={evento.t}>{fechaHora(evento.t)}</time>
            </li>
          ))}
        </ol>
      </details>

      <footer className="asi-diag-pie">
        <button
          type="button"
          className="asi-boton asi-boton--texto"
          onClick={() => estado.irA('conversacion', 'Volvió a modificar sus respuestas.')}
        >
          <Undo2 size={15} aria-hidden="true" />
          Modificar respuestas
        </button>
        <div className="asi-diag-pie-accion">
          {resumen.confirmadas === 0 ? <small>Confirma al menos una fuente para continuar.</small> : null}
          <button
            type="button"
            className="asi-boton"
            disabled={resumen.confirmadas === 0}
            onClick={() => estado.irA('preparacion', 'Aceptó el diagnóstico y pasó a preparar el inventario.')}
          >
            Aceptar y preparar inventario
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  )
}
