import { calcularLayoutCodigoBarraChica } from './CalcularLayoutCodigoBarraChica.js'
import { calcularTamanoCodigoChico } from './CalcularTamanoCodigoChico.js'
import { medirAnchoTextoEtiquetaChica } from './MedirTextoEtiquetaChica.js'
import { calcularDescripcionSinCodigo } from './CalcularDescripcionSinCodigo.js'
import { normalizarUbicacionEtiqueta } from './NormalizarUbicacionEtiqueta.js'

const MM_POR_PT = 0.352777778
const TAMANO_MINIMO_PT = 4
const TAMANO_MAXIMO_AUTOMATICO_PT = 18
const RESERVA_INFERIOR_MM = 3

export function calcularLayoutEtiqueta5x2p5({ etiqueta = {}, configuracion, anchoReferenciaPx = 1500 }) {
  const { pagina } = configuracion
  const margen = pagina.margenes.todos
  const anchoDisponible = pagina.ancho - 2 * margen
  const inicioDescripcion = configuracion.descripcion.inicioY
  const altoDisponible = pagina.alto - margen - inicioDescripcion - RESERVA_INFERIOR_MM
  const codigo = String(etiqueta.codigo || '').trim().toUpperCase()
  const descripcion = String(etiqueta.descripcion || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').toUpperCase()
  const lineas = descripcion.split('\n').slice(0, configuracion.descripcion.maximoLineas)
  const ubicacion = normalizarUbicacionEtiqueta(etiqueta.ubicacion)
  const tamanoCodigo = calcularTamanoCodigoChico(codigo, anchoDisponible)
  let tamanoDescripcion = TAMANO_MAXIMO_AUTOMATICO_PT
  while (tamanoDescripcion > TAMANO_MINIMO_PT && (
    lineas.some((linea) => medirAnchoTextoEtiquetaChica(linea, tamanoDescripcion) > anchoDisponible) ||
    lineas.length * tamanoDescripcion * MM_POR_PT * 0.95 > altoDisponible
  )) tamanoDescripcion -= 0.25
  const anchoMayor = Math.max(0, ...lineas.map((linea) => medirAnchoTextoEtiquetaChica(linea, tamanoDescripcion)))
  const tamanoAutomatico = anchoMayor > anchoDisponible ? tamanoDescripcion * anchoDisponible / anchoMayor : tamanoDescripcion
  const tamanoManual = Number(etiqueta.tamanoDescripcionPt)
  const tamanoFinal = etiqueta.tamanoDescripcionPt !== null && etiqueta.tamanoDescripcionPt !== undefined && Number.isFinite(tamanoManual)
    ? Math.min(40, Math.max(2, tamanoManual))
    : tamanoAutomatico
  const layout = {
    codigo: { texto: codigo, tamanoPt: tamanoCodigo, posicionY: margen + tamanoCodigo * MM_POR_PT * 0.79 },
    codigoBarra: calcularLayoutCodigoBarraChica(configuracion),
    descripcion: {
      lineas: lineas.map((texto) => ({ texto, tamanoPt: tamanoFinal })),
      tamanoPt: tamanoFinal,
      posicionY: inicioDescripcion + tamanoFinal * MM_POR_PT * 0.79,
      interlineadoPt: tamanoFinal * 0.95,
    },
    ubicacion: {
      texto: ubicacion,
      tamanoPt: configuracion.ubicacion.tamanoFuente,
      posicionX: configuracion.ubicacion.posicionX,
      posicionY: configuracion.ubicacion.posicionY,
    },
    anchoReferenciaPx,
  }
  if (!codigo) layout.descripcion = calcularDescripcionSinCodigo({ etiqueta, configuracion, ubicacion: layout.ubicacion })
  return layout
}
