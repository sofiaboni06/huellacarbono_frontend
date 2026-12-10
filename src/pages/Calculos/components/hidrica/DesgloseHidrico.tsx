import { ArrowDownRight, ArrowUpRight, Boxes, Factory, Layers, MapPinned } from 'lucide-react'
import type { ReactNode } from 'react'
import type { RegistroDatoHidrico } from '../../../../types/hidricos'
import type { CalculoHidrico } from '../../../../types/hidricosCalculo'
import {
  construirDesgloseHidrico,
  formatearNumeroHidrico,
  formatearVolumenHidrico,
  numeroSeguro,
  type FilaHidrica,
} from '../../informeHidrico'
import './resultadosHidricos.css'

interface Props {
  resultado: CalculoHidrico
  registros: RegistroDatoHidrico[]
}

interface SeccionDesglose {
  id: string
  titulo: string
  descripcion: string
  icono: ReactNode
  filas: FilaHidrica[]
  vacio: string
}

function TablaFilas({ filas, vacio }: { filas: FilaHidrica[]; vacio: string }) {
  if (filas.length === 0) {
    return <p className="hidrica-analisis__vacio">{vacio}</p>
  }
  return (
    <div className="hidrica-analisis__tabla-envoltura">
      <table className="hidrica-analisis__tabla">
        <thead>
          <tr>
            <th scope="col">Concepto</th>
            <th scope="col">Volumen</th>
            <th scope="col">Detalle</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, indice) => (
            <tr key={`${fila.concepto}-${indice}`}>
              <th scope="row">{fila.concepto}</th>
              <td>{fila.valor}</td>
              <td>{fila.detalle}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function DesgloseHidrico({ resultado, registros }: Props) {
  const unidad = resultado.unidadResultadoSimbolo ?? 'm³'
  const desglose = construirDesgloseHidrico(resultado, registros, unidad)

  const lineas = resultado.resultados
  const directas = lineas.filter((linea) => linea.modalidad !== 'INDIRECTO')
  const indirectas = lineas.filter((linea) => linea.modalidad === 'INDIRECTO')
  const totalDirecto = directas.reduce((suma, linea) => suma + numeroSeguro(linea.valor), 0)
  const totalIndirecto = indirectas.reduce((suma, linea) => suma + numeroSeguro(linea.valor), 0)
  const total = Math.max(numeroSeguro(resultado.totalHuella), totalDirecto + totalIndirecto, 1)

  const secciones: SeccionDesglose[] = [
    {
      id: 'componente',
      titulo: 'Por componente',
      descripcion: 'Aporte de cada tipo de agua al resultado.',
      icono: <Layers size={17} strokeWidth={2.2} />,
      filas: desglose.porComponente,
      vacio: 'El motor no devolvió líneas por componente.',
    },
    {
      id: 'actividad',
      titulo: 'Por actividad',
      descripcion: 'Consumo asociado a cada actividad del proceso.',
      icono: <Factory size={17} strokeWidth={2.2} />,
      filas: desglose.porActividad,
      vacio: 'No hay actividades asociadas a las líneas de resultado.',
    },
    {
      id: 'fuente',
      titulo: 'Por fuente de abastecimiento',
      descripcion: 'Volumen neto captado menos retornado por fuente.',
      icono: <MapPinned size={17} strokeWidth={2.2} />,
      filas: desglose.porFuente,
      vacio: 'No hay registros de agua azul con fuente de abastecimiento.',
    },
    {
      id: 'producto',
      titulo: 'Por producto',
      descripcion: 'Huella indirecta embebida en bienes y servicios.',
      icono: <Boxes size={17} strokeWidth={2.2} />,
      filas: desglose.porProducto,
      vacio: 'No se registraron productos con factor de huella hídrica.',
    },
  ]

  return (
    <div className="hidrica-analisis">
      <div className="hidrica-analisis__directos">
        <article className="hidrica-analisis__tarjeta hidrica-analisis__tarjeta--directa">
          <span className="hidrica-analisis__icono" aria-hidden="true">
            <ArrowDownRight size={18} strokeWidth={2.3} />
          </span>
          <div>
            <p>Huella directa</p>
            <strong>{formatearVolumenHidrico(totalDirecto, unidad)}</strong>
            <span>
              {directas.length} línea{directas.length === 1 ? '' : 's'} ·{' '}
              {formatearNumeroHidrico((totalDirecto / total) * 100, 2)}% del total
            </span>
          </div>
        </article>
        <article className="hidrica-analisis__tarjeta hidrica-analisis__tarjeta--indirecta">
          <span className="hidrica-analisis__icono" aria-hidden="true">
            <ArrowUpRight size={18} strokeWidth={2.3} />
          </span>
          <div>
            <p>Huella indirecta</p>
            <strong>{formatearVolumenHidrico(totalIndirecto, unidad)}</strong>
            <span>
              {indirectas.length} línea{indirectas.length === 1 ? '' : 's'} ·{' '}
              {formatearNumeroHidrico((totalIndirecto / total) * 100, 2)}% del total
            </span>
          </div>
        </article>
      </div>

      <div className="hidrica-analisis__grid">
        {secciones.map((seccion) => (
          <section key={seccion.id} className="hidrica-analisis__card">
            <header className="hidrica-analisis__card-cabecera">
              <span className="hidrica-analisis__icono" aria-hidden="true">
                {seccion.icono}
              </span>
              <div>
                <h4>{seccion.titulo}</h4>
                <p>{seccion.descripcion}</p>
              </div>
            </header>
            <TablaFilas filas={seccion.filas} vacio={seccion.vacio} />
          </section>
        ))}
      </div>

      <div className="hidrica-analisis__grid hidrica-analisis__grid--dos">
        <section className="hidrica-analisis__card">
          <header className="hidrica-analisis__card-cabecera">
            <span className="hidrica-analisis__icono" aria-hidden="true">
              <ArrowDownRight size={17} strokeWidth={2.2} />
            </span>
            <div>
              <h4>Resultados directos</h4>
              <p>Operaciones propias de la organización.</p>
            </div>
          </header>
          <TablaFilas
            filas={desglose.directos}
            vacio="No hay líneas directas en el resultado."
          />
        </section>
        <section className="hidrica-analisis__card">
          <header className="hidrica-analisis__card-cabecera">
            <span className="hidrica-analisis__icono" aria-hidden="true">
              <ArrowUpRight size={17} strokeWidth={2.2} />
            </span>
            <div>
              <h4>Resultados indirectos</h4>
              <p>Cadena de suministro y productos adquiridos.</p>
            </div>
          </header>
          <TablaFilas
            filas={desglose.indirectos}
            vacio="No hay líneas indirectas en el resultado."
          />
        </section>
      </div>
    </div>
  )
}
