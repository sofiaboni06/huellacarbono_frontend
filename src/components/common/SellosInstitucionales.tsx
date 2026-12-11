import senaBlanco from '../../assets/images/sena-blanco.png'
import senaVerde from '../../assets/images/sena-verde.png'
import fabricaClaro from '../../assets/images/logo-fabrica-software.png'
import fabricaOscuro from '../../assets/images/logo-fabrica-oscuro.png'
import './SellosInstitucionales.css'

/** Firmas institucionales con fondo transparente; `fondo` indica sobre qué superficie se dibujan. */
export default function SellosInstitucionales({ fondo = 'oscuro' }: { fondo?: 'oscuro' | 'claro' }) {
  const claro = fondo === 'claro'
  return (
    <span className="sigeca-sellos" role="group" aria-label="Identidad institucional">
      <img className="sigeca-sellos__sena" src={claro ? senaVerde : senaBlanco} alt="SENA" width="74" height="74" />
      <img className="sigeca-sellos__fabrica" src={claro ? fabricaOscuro : fabricaClaro} alt="Fábrica de Software CTPI"
        width="684" height="255" />
    </span>
  )
}
