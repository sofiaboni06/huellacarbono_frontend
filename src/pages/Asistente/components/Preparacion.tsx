import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, CircleSlash, Loader2, Save } from 'lucide-react'
import { useAviso } from '../../../components/layout/PlantillaVista'
import { ErrorApi } from '../../../services/api'
import { listarOrganizacionesCalculo } from '../../../services/calculosService'
import type { Organizacion } from '../../../services/organizacionesService'
import { opcionesPapel } from '../../../services/papelesService'
import type { OpcionesPapel } from '../../../services/papelesService'
import { enlaceAProcedimiento } from '../guia'
import { mapearACatalogo } from '../motor/catalogo'
import type { EstadoCoincidencia } from '../motor/catalogo'
import type { EstadoAsistente } from '../useAsistente'
import { IconoDeFuente, PildoraAlcance } from './comunes'

const ETIQUETA_ESTADO: Record<EstadoCoincidencia, { texto: string; clase: string }> = {
  lista: { texto: 'Lista para registrar', clase: 'lista' },
  revisar_alcance: { texto: 'Revisar alcance', clase: 'revisar' },
  sin_coincidencia: { texto: 'Sin coincidencia en el catálogo', clase: 'sin' },
}

/**
 * Último paso: cruza las fuentes confirmadas con los catálogos reales de la
 * organización. No crea nada; indica qué está listo para registrar en el
 * cálculo y qué debe resolver quien administra los catálogos.
 */
export default function Preparacion({ estado }: { estado: EstadoAsistente }) {
  const { actual, derivados } = estado
  const avisar = useAviso()
  const [organizaciones, setOrganizaciones] = useState<Organizacion[]>([])
  const [cargandoOrgs, setCargandoOrgs] = useState(true)
  const [cargadas, setOpciones] = useState<{ organizacionId: string; datos: OpcionesPapel } | null>(null)
  const [organizacionFallida, setOrganizacionFallida] = useState('')
  const organizacionId = actual?.organizacionId ?? ''
  const opciones = organizacionId && cargadas?.organizacionId === organizacionId ? cargadas.datos : null
  const falloOpciones = Boolean(organizacionId) && !opciones && organizacionFallida === organizacionId
  const cargandoOpciones = Boolean(organizacionId) && !opciones && !falloOpciones

  useEffect(() => {
    let activo = true
    void listarOrganizacionesCalculo()
      .then((lista) => {
        if (activo) setOrganizaciones(lista)
      })
      .catch((error: unknown) => {
        if (activo) avisar(error instanceof ErrorApi ? error.message : 'No se pudieron cargar las organizaciones.', 'error')
      })
      .finally(() => {
        if (activo) setCargandoOrgs(false)
      })
    return () => {
      activo = false
    }
  }, [avisar])

  useEffect(() => {
    if (!organizacionId) return
    let activo = true
    void opcionesPapel(organizacionId)
      .then((datos) => {
        if (activo) setOpciones({ organizacionId, datos })
      })
      .catch((error: unknown) => {
        if (!activo) return
        setOrganizacionFallida(organizacionId)
        avisar(error instanceof ErrorApi ? error.message : 'No se pudieron cargar los catálogos de la organización.', 'error')
      })
    return () => {
      activo = false
    }
  }, [organizacionId, avisar])

  const confirmadas = useMemo(
    () => (derivados ? derivados.fuentes.filter((fuente) => fuente.estado === 'confirmada') : []),
    [derivados],
  )
  const coincidencias = useMemo(() => (opciones ? mapearACatalogo(confirmadas, opciones) : []), [opciones, confirmadas])

  if (!actual || !derivados) return null

  const listas = coincidencias.filter((item) => item.estado === 'lista').length

  function guardarYSalir() {
    estado.salir()
    avisar('Caracterización guardada. Puedes retomarla cuando quieras.', 'exito')
  }

  return (
    <div className="asi-preparacion">
      <header className="asi-diag-cab">
        <p className="asi-eyebrow">Último paso</p>
        <h2>Preparemos tu inventario</h2>
        <p className="asi-lead">
          Cruzamos las {confirmadas.length} fuentes que confirmaste con los catálogos oficiales de tu organización. El
          cálculo lo hace el motor de la plataforma, con sus propios factores.
        </p>
      </header>

      <section className="asi-org" aria-labelledby="asi-org-titulo">
        <h3 id="asi-org-titulo">¿Para qué organización es este inventario?</h3>
        {cargandoOrgs ? (
          <p className="asi-ayuda-texto">
            <Loader2 size={15} className="asi-giro" aria-hidden="true" /> Cargando organizaciones…
          </p>
        ) : organizaciones.length === 0 ? (
          <p className="asi-ayuda-texto">
            No tienes organizaciones disponibles para calcular. Pide que te asignen una o crea una en el módulo de
            organizaciones.
          </p>
        ) : (
          <select
            value={organizacionId}
            onChange={(evento) => estado.elegirOrganizacion(evento.target.value)}
            aria-labelledby="asi-org-titulo"
          >
            <option value="">Selecciona una organización</option>
            {organizaciones.map((organizacion) => (
              <option key={organizacion.id} value={organizacion.id}>
                {organizacion.nombre}
              </option>
            ))}
          </select>
        )}
      </section>

      {organizacionId ? (
        cargandoOpciones ? (
          <p className="asi-ayuda-texto">
            <Loader2 size={15} className="asi-giro" aria-hidden="true" /> Consultando catálogos…
          </p>
        ) : falloOpciones ? (
          <p className="asi-ayuda-texto">
            No pudimos consultar los catálogos. Vuelve a elegir la organización para reintentar.
          </p>
        ) : opciones ? (
          <section aria-labelledby="asi-cat-titulo">
            <div className="asi-grupo-cab">
              <h3 id="asi-cat-titulo">Coincidencias con el catálogo</h3>
              <span className="asi-contador">
                {listas} de {coincidencias.length} listas para registrar
              </span>
            </div>
            <div className="asi-fuentes">
              {coincidencias.map((coincidencia) => {
                const fuente = confirmadas.find((item) => item.id === coincidencia.fuenteId)
                const etiqueta = ETIQUETA_ESTADO[coincidencia.estado]
                return (
                  <article key={coincidencia.fuenteId} className={`asi-fuente asi-cat asi-cat--${etiqueta.clase}`}>
                    <header>
                      <span className="asi-fuente-icono" aria-hidden="true">
                        {fuente ? <IconoDeFuente icono={fuente.icono} size={20} /> : null}
                      </span>
                      <div className="asi-fuente-titulo">
                        <h4>{coincidencia.nombre}</h4>
                        <div className="asi-fila-meta">
                          <PildoraAlcance alcance={fuente?.alcance ?? null} />
                          <span className={`asi-estado asi-estado--${etiqueta.clase}`}>
                            {coincidencia.estado === 'lista' ? (
                              <CheckCircle2 size={13} aria-hidden="true" />
                            ) : coincidencia.estado === 'revisar_alcance' ? (
                              <AlertTriangle size={13} aria-hidden="true" />
                            ) : (
                              <CircleSlash size={13} aria-hidden="true" />
                            )}
                            {etiqueta.texto}
                          </span>
                        </div>
                      </div>
                    </header>
                    {coincidencia.actividades.length > 0 ? (
                      <div className="asi-cat-bloque">
                        <h5>Actividades de emisión del catálogo</h5>
                        <ul>
                          {coincidencia.actividades.map((actividad) => (
                            <li key={actividad.id}>
                              {actividad.nombre}
                              {actividad.alcance ? <small> · Alcance {actividad.alcance}</small> : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {coincidencia.fuentes.length > 0 ? (
                      <div className="asi-cat-bloque">
                        <h5>Fuentes de emisión</h5>
                        <ul>
                          {coincidencia.fuentes.map((item) => (
                            <li key={item.id}>
                              {item.nombre}
                              {item.unidades ? <small> · {item.unidades}</small> : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {coincidencia.avisos.map((aviso) => (
                      <p key={aviso} className="asi-aviso-cat">
                        <AlertTriangle size={14} aria-hidden="true" />
                        {aviso}
                      </p>
                    ))}
                    {fuente ? (
                      <div className="asi-cat-bloque">
                        <h5>Ten a mano</h5>
                        <ul>
                          {fuente.datos.map((dato) => (
                            <li key={dato}>{dato}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </article>
                )
              })}
            </div>
          </section>
        ) : null
      ) : null}

      <footer className="asi-diag-pie">
        <button
          type="button"
          className="asi-boton asi-boton--texto"
          onClick={() => estado.irA('diagnostico', 'Volvió al diagnóstico.')}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Volver al diagnóstico
        </button>
        <div className="asi-diag-pie-accion">
          <button type="button" className="asi-boton asi-boton--suave" onClick={guardarYSalir}>
            <Save size={15} aria-hidden="true" />
            Guardar y salir
          </button>
          <Link className="asi-boton" to={enlaceAProcedimiento(actual.id)}>
            Registrar datos de actividad
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </div>
  )
}
