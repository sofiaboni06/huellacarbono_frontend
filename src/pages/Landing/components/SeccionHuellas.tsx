import type { LucideIcon } from 'lucide-react'
import { Check, Droplets, Leaf } from 'lucide-react'
import fotoAgua from '../../../assets/images/ld-escena-agua.jpg'
import fotoCarbono from '../../../assets/images/ld-escena-carbono.jpg'
import BotonLanding from './BotonLanding'

interface Huella {
  id: 'carbono' | 'agua'
  titulo: string
  unidad: string
  texto: string
  Icono: LucideIcon
  foto: string
  puntos: string[]
}

/** Capacidades que existen hoy en la aplicación (calculadoras, histórico, metas y reportes). */
const HUELLAS: Huella[] = [
  {
    id: 'carbono',
    titulo: 'Huella de carbono',
    unidad: 't CO₂e',
    texto: 'Mide las emisiones de gases de efecto invernadero de tu organización.',
    Icono: Leaf,
    foto: fotoCarbono,
    puntos: [
      'Alcances 1, 2 y 3 con factores de emisión',
      'Datos de actividad por sede y período',
      'Reportes con gráficas descargables',
    ],
  },
  {
    id: 'agua',
    titulo: 'Huella hídrica',
    unidad: 'm³',
    texto: 'Conoce cuánta agua consumen y contaminan tus procesos.',
    Icono: Droplets,
    foto: fotoAgua,
    puntos: [
      'Agua azul, verde y gris',
      'Histórico y comparación entre períodos',
      'Metas y alertas de reducción',
    ],
  },
]

export default function SeccionHuellas() {
  return (
    <section className="ld-huellas" aria-labelledby="ld-huellas-titulo">
      <div className="ld-contenedor">
        <header className="ld-seccion__cabecera" data-revelar>
          <h2 id="ld-huellas-titulo">Dos huellas, una sola plataforma</h2>
          <p>Calcula, compara y sigue tu impacto en carbono y agua desde el mismo lugar.</p>
        </header>

        <div className="ld-huellas__lista">
          {HUELLAS.map(({ id, titulo, unidad, texto, Icono, foto, puntos }) => (
            <article className={`ld-huella ld-huella--${id}`} key={id} data-revelar>
              <figure className="ld-huella__foto" aria-hidden="true">
                <img src={foto} alt="" loading="lazy" decoding="async" />
              </figure>
              <div className="ld-huella__cabecera">
                <span className="ld-huella__icono" aria-hidden="true">
                  <Icono size={24} strokeWidth={2} />
                </span>
                <span className="ld-huella__unidad">{unidad}</span>
              </div>
              <h3>{titulo}</h3>
              <p>{texto}</p>
              <ul>
                {puntos.map((punto) => (
                  <li key={punto}>
                    <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                    {punto}
                  </li>
                ))}
              </ul>
              <BotonLanding to={`/calculos?tipo=${id === 'agua' ? 'hidrica' : 'carbono'}`} variante="contorno">
                Calcular {titulo.toLowerCase()}
              </BotonLanding>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
