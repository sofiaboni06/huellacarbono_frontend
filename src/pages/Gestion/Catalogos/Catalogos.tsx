import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/common/PageHeader'
import PlantillaVista from '../../../components/layout/PlantillaVista'
import { usePerfil } from '../../../context/PerfilContext'
import PanelCadena from './PanelCadena'
import PanelCriteriosCalidad from './PanelCriteriosCalidad'
import PanelFactores from './PanelFactores'
import PanelLexico from './lexico/PanelLexico'
import PanelMetodologias from './PanelMetodologias'
import PanelParametros from './PanelParametros'
import PanelProductosHidricos from './PanelProductosHidricos'
import PanelSimple from './PanelSimple'
import './Catalogos.css'

const SECCIONES = [
  {
    id: 'cadena',
    etiqueta: 'Alcances 1, 2 y 3',
    permiso: 'alcance_emision.ver',
  },
  {
    id: 'tipos-agua',
    etiqueta: 'Tipos de agua',
    permiso: 'tipo_agua.ver',
  },
  {
    id: 'componentes',
    etiqueta: 'Componentes hídricos',
    permiso: 'componente_hidrico.ver',
  },
  {
    id: 'alcances',
    etiqueta: 'Nombres de alcance',
    permiso: 'alcance_emision.ver',
  },
  {
    id: 'metodologias',
    etiqueta: 'Metodologías',
    permiso: 'metodologia.ver',
  },
  {
    id: 'factores',
    etiqueta: 'Factores de emisión',
    permiso: 'factor_emision.ver',
  },
  {
    id: 'parametros',
    etiqueta: 'Parámetros hídricos',
    permiso: 'parametro_hidrico.ver',
  },
  {
    id: 'criterios-calidad',
    etiqueta: 'Criterios agua gris',
    permiso: 'parametro_hidrico.ver',
  },
  {
    id: 'productos-hidricos',
    etiqueta: 'Productos hídricos',
    permiso: 'producto_hidrico.ver',
  },
  {
    id: 'lexico',
    etiqueta: 'Léxico de la guía',
    permiso: 'asistente_lexico.ver',
  },
] as const

export default function Catalogos() {
  const { puede } = usePerfil()
  const [params, setParams] = useSearchParams()
  const visibles = useMemo(() => SECCIONES.filter((seccion) => puede(seccion.permiso)), [puede])
  const pedida = params.get('seccion')
  const activa = visibles.find((seccion) => seccion.id === pedida)?.id ?? visibles[0]?.id

  return (
    <PlantillaVista titulo="Catálogos" className="gst gst-usuarios cat">
      <PageHeader
        titulo="Catálogos"
        subtitulo="La calculadora elige alcance, actividad, fuente y el factor de esa fuente. Aquí se cargan esos datos."
      />
      <nav className="gst-tabs" aria-label="Catálogos paramétricos">
        {visibles.map((seccion) => (
          <button
            key={seccion.id}
            type="button"
            className={`gst-tab ${activa === seccion.id ? 'activo' : ''}`}
            aria-current={activa === seccion.id ? 'page' : undefined}
            onClick={() => setParams({ seccion: seccion.id })}
          >
            {seccion.etiqueta}
          </button>
        ))}
      </nav>

      {activa === 'cadena' ? <PanelCadena /> : null}
      {activa === 'tipos-agua' ? (
        <PanelSimple
          ruta="tipos-agua"
          titulo="Tipos de agua"
          descripcion="Clasifica el agua que se mide en una actividad: acueducto, pozo, lluvia, residual o reutilizada."
          permisoCrear="tipo_agua.crear"
          permisoEditar="tipo_agua.editar"
        />
      ) : null}
      {activa === 'componentes' ? (
        <PanelSimple
          ruta="componentes-hidricos"
          titulo="Componentes hídricos"
          descripcion="Partes del resultado: agua azul, agua verde y agua gris. No es el agua que se midió."
          permisoCrear="componente_hidrico.crear"
          permisoEditar="componente_hidrico.editar"
        />
      ) : null}
      {activa === 'alcances' ? (
        <PanelSimple
          ruta="alcances-emision"
          titulo="Alcances de emisión"
          descripcion="Alcance 1 es lo que la sede quema o fuga. Alcance 2 es la energía comprada. Alcance 3 es lo indirecto."
          permisoCrear="alcance_emision.crear"
          permisoEditar="alcance_emision.editar"
        />
      ) : null}
      {activa === 'metodologias' ? <PanelMetodologias /> : null}
      {activa === 'factores' ? <PanelFactores /> : null}
      {activa === 'parametros' ? <PanelParametros /> : null}
      {activa === 'criterios-calidad' ? <PanelCriteriosCalidad /> : null}
      {activa === 'productos-hidricos' ? <PanelProductosHidricos /> : null}
      {activa === 'lexico' ? <PanelLexico /> : null}
    </PlantillaVista>
  )
}
