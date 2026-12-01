import { ShieldCheck, X } from 'lucide-react'
import type {
  FiltrosEstadisticas as Filtros,
  OpcionesEstadisticas,
  OrganizacionEstadisticas,
} from '../../../services/estadisticasCarbonoService'
import { alternarId } from '../estadisticasFormato'

interface FiltrosEstadisticasProps {
  organizaciones: OrganizacionEstadisticas[]
  organizacionId: number | null
  onOrganizacion: (id: number) => void
  opciones: OpcionesEstadisticas | null
  filtros: Filtros | null
  onCambiar: (filtros: Filtros) => void
  deshabilitado?: boolean
}

function aId(valor: string): number | null {
  const id = Number(valor)
  return Number.isInteger(id) && id > 0 ? id : null
}

function unaLista(valor: string): number[] {
  const id = aId(valor)
  return id === null ? [] : [id]
}

/**
 * Filtros de la vista. La organización se elige aquí (selector local de Reportes);
 * las opciones de cada filtro vienen del backend y ya respetan las sedes autorizadas.
 */
export default function FiltrosEstadisticas({
  organizaciones,
  organizacionId,
  onOrganizacion,
  opciones,
  filtros,
  onCambiar,
  deshabilitado = false,
}: FiltrosEstadisticasProps) {
  const listo = Boolean(opciones && filtros)
  const actividades = (opciones?.actividadesOperativas ?? []).filter(
    (actividad) => !filtros?.sedeId || actividad.sedeId === filtros.sedeId,
  )
  const alcanceElegido = filtros?.alcanceIds[0] ?? null
  const categorias = (opciones?.categoriasEmision ?? []).filter(
    (categoria) => alcanceElegido === null || categoria.alcanceId === alcanceElegido,
  )
  const hayFiltros = Boolean(
    filtros &&
      (filtros.sedeId !== null ||
        filtros.periodoIds.length ||
        filtros.alcanceIds.length ||
        filtros.fuenteIds.length ||
        filtros.actividadOperativaIds.length ||
        filtros.categoriaEmisionIds.length),
  )

  function cambiar(parcial: Partial<Filtros>) {
    if (!filtros) return
    onCambiar({ ...filtros, ...parcial })
  }

  function cambiarSede(valor: string) {
    if (!filtros || !opciones) return
    const sedeId = aId(valor)
    // Una actividad de otra sede ya no aplica.
    const actividadOperativaIds = filtros.actividadOperativaIds.filter((id) => {
      const actividad = opciones.actividadesOperativas.find((item) => item.id === id)
      return sedeId === null || actividad?.sedeId === sedeId
    })
    onCambiar({ ...filtros, sedeId, actividadOperativaIds })
  }

  function cambiarAlcance(valor: string) {
    if (!filtros || !opciones) return
    const alcanceIds = unaLista(valor)
    const categoriaEmisionIds = filtros.categoriaEmisionIds.filter((id) => {
      const categoria = opciones.categoriasEmision.find((item) => item.id === id)
      return !alcanceIds.length || categoria?.alcanceId === alcanceIds[0]
    })
    onCambiar({ ...filtros, alcanceIds, categoriaEmisionIds })
  }

  function limpiar() {
    if (!filtros) return
    onCambiar({
      organizacionId: filtros.organizacionId,
      sedeId: null,
      periodoIds: [],
      alcanceIds: [],
      fuenteIds: [],
      actividadOperativaIds: [],
      categoriaEmisionIds: [],
    })
  }

  return (
    <section className="est-filtros" aria-label="Filtros de estadísticas">
      <div className="est-filtros-rejilla">
        <div className="vst-campo est-campo">
          <label htmlFor="est-organizacion">Organización</label>
          <select
            id="est-organizacion"
            className="vst-select"
            value={organizacionId ?? ''}
            disabled={!organizaciones.length}
            onChange={(evento) => {
              const id = aId(evento.target.value)
              if (id !== null) onOrganizacion(id)
            }}
          >
            {organizaciones.length ? null : <option value="">Sin organizaciones disponibles</option>}
            {organizaciones.map((organizacion) => (
              <option key={organizacion.id} value={organizacion.id}>
                {organizacion.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="vst-campo est-campo">
          <label htmlFor="est-sede">Sede</label>
          <select
            id="est-sede"
            className="vst-select"
            value={filtros?.sedeId ?? ''}
            disabled={!listo || deshabilitado}
            onChange={(evento) => cambiarSede(evento.target.value)}
          >
            <option value="">
              {opciones?.acceso.tipo === 'PARCIAL' ? 'Todas mis sedes asignadas' : 'Todas las sedes'}
            </option>
            {(opciones?.sedes ?? []).map((sede) => (
              <option key={sede.id} value={sede.id}>
                {sede.nombre}
                {sede.activa ? '' : ' (inactiva)'}
              </option>
            ))}
          </select>
        </div>

        <div className="vst-campo est-campo">
          <label htmlFor="est-alcance">Alcance</label>
          <select
            id="est-alcance"
            className="vst-select"
            value={alcanceElegido ?? ''}
            disabled={!listo || deshabilitado}
            onChange={(evento) => cambiarAlcance(evento.target.value)}
          >
            <option value="">Todos los alcances</option>
            {(opciones?.alcances ?? []).map((alcance) => (
              <option key={alcance.id} value={alcance.id}>
                {alcance.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="vst-campo est-campo">
          <label htmlFor="est-fuente">Fuente de emisión</label>
          <select
            id="est-fuente"
            className="vst-select"
            value={filtros?.fuenteIds[0] ?? ''}
            disabled={!listo || deshabilitado}
            onChange={(evento) => cambiar({ fuenteIds: unaLista(evento.target.value) })}
          >
            <option value="">Todas las fuentes</option>
            {(opciones?.fuentes ?? []).map((fuente) => (
              <option key={fuente.id} value={fuente.id}>
                {fuente.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="vst-campo est-campo">
          <label htmlFor="est-actividad">Actividad operativa</label>
          <select
            id="est-actividad"
            className="vst-select"
            value={filtros?.actividadOperativaIds[0] ?? ''}
            disabled={!listo || deshabilitado}
            onChange={(evento) => cambiar({ actividadOperativaIds: unaLista(evento.target.value) })}
          >
            <option value="">Todas las actividades</option>
            {actividades.map((actividad) => (
              <option key={actividad.id} value={actividad.id}>
                {actividad.nombre}
                {actividad.sede && !filtros?.sedeId ? ` — ${actividad.sede}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="vst-campo est-campo">
          <label htmlFor="est-categoria">Categoría de emisión</label>
          <select
            id="est-categoria"
            className="vst-select"
            value={filtros?.categoriaEmisionIds[0] ?? ''}
            disabled={!listo || deshabilitado}
            onChange={(evento) => cambiar({ categoriaEmisionIds: unaLista(evento.target.value) })}
          >
            <option value="">Todas las categorías</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {[categoria.codigo, categoria.nombre].filter(Boolean).join(' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="est-periodos" role="group" aria-label="Periodos">
        <span className="est-periodos-titulo">Periodos</span>
        <button
          type="button"
          className={`est-chip ${filtros?.periodoIds.length ? '' : 'est-chip--activo'}`}
          aria-pressed={!filtros?.periodoIds.length}
          disabled={!listo || deshabilitado}
          onClick={() => cambiar({ periodoIds: [] })}
        >
          Todos
        </button>
        {(opciones?.periodos ?? []).map((periodo) => {
          const activo = Boolean(filtros?.periodoIds.includes(periodo.id))
          return (
            <button
              key={periodo.id}
              type="button"
              className={`est-chip ${activo ? 'est-chip--activo' : ''} ${periodo.tieneCalculo ? '' : 'est-chip--sin-calculo'}`}
              aria-pressed={activo}
              disabled={!listo || deshabilitado}
              title={periodo.tieneCalculo ? `${periodo.fechaInicio} a ${periodo.fechaFin}` : 'Periodo sin cálculo de carbono'}
              onClick={() => filtros && cambiar({ periodoIds: alternarId(filtros.periodoIds, periodo.id) })}
            >
              {periodo.nombre}
              {periodo.tieneCalculo ? null : <small> · sin cálculo</small>}
            </button>
          )
        })}
        {hayFiltros ? (
          <button type="button" className="est-limpiar" onClick={limpiar} disabled={deshabilitado}>
            <X size={14} strokeWidth={2.4} aria-hidden="true" />
            Limpiar filtros
          </button>
        ) : null}
      </div>

      {opciones?.acceso.tipo === 'PARCIAL' ? (
        <p className="est-acceso" role="note">
          <ShieldCheck size={15} strokeWidth={2.3} aria-hidden="true" />
          Ves únicamente los resultados de las sedes asignadas a tu usuario.
        </p>
      ) : null}
    </section>
  )
}
