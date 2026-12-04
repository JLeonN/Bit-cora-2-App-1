import { medirAnchoTextoEtiquetaChica } from './MedirTextoEtiquetaChica.js'

const MM_POR_PT = 0.352777778

export function calcularDescripcionSinCodigo({ etiqueta, configuracion, ubicacion }) {
  const { pagina } = configuracion
  const margen = pagina.margenes?.todos ?? 1.5
  const ancho = pagina.ancho - margen * 2
  const altoInferior = ubicacion.texto
    ? Math.min(pagina.alto - margen, ubicacion.posicionY - ubicacion.tamanoPt * MM_POR_PT)
    : pagina.alto - margen
  const altoDisponible = Math.max(1, altoInferior - margen)
  const lineas = String(etiqueta.descripcion || '').replace(/\r\n?/g, '\n').toUpperCase().split('\n')
  const maximo = pagina.alto > 25 ? 80 : 40
  const automatico = Math.min(maximo, altoDisponible / (lineas.length * MM_POR_PT * 0.95))
  const manual = Number(etiqueta.tamanoDescripcionPt)
  const base = etiqueta.tamanoDescripcionPt != null && Number.isFinite(manual)
    ? Math.min(maximo, Math.max(2, manual))
    : automatico
  const factor = automatico > 0 ? base / automatico : 1
  const interlineadoPt = base * 0.95
  const superior = margen + (altoDisponible - lineas.length * interlineadoPt * MM_POR_PT) / 2
  return {
    lineas: lineas.map((texto) => {
      const anchoAutomatico = medirAnchoTextoEtiquetaChica(texto, automatico)
      const tamanoAutomatico = anchoAutomatico > ancho ? automatico * ancho / anchoAutomatico : automatico
      return { texto, tamanoPt: tamanoAutomatico * factor }
    }),
    tamanoPt: base,
    posicionY: superior + base * MM_POR_PT * 0.79,
    interlineadoPt,
  }
}
