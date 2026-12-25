export const PREFIJO_ESCANER_CHINO = 'P06'
export const PREFIJOS_CODIGO_ALTERNATIVO = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06']

export function normalizarCodigoBusqueda(valor) {
  return String(valor || '')
    .trim()
    .toUpperCase()
}

export function quitarPrefijoEscanerChino(valor) {
  const codigo = normalizarCodigoBusqueda(valor)
  return codigo.startsWith(PREFIJO_ESCANER_CHINO)
    ? codigo.slice(PREFIJO_ESCANER_CHINO.length)
    : codigo
}

export function obtenerCoincidenciasExactasConPrefijo(articulos, valor) {
  const codigoLeido = normalizarCodigoBusqueda(valor)
  if (!Array.isArray(articulos) || codigoLeido.length <= 3) return null

  const prefijo = PREFIJOS_CODIGO_ALTERNATIVO.find((valorPrefijo) =>
    codigoLeido.startsWith(valorPrefijo),
  )
  if (!prefijo) return null

  const codigoSinPrefijo = codigoLeido.slice(prefijo.length)
  if (!codigoSinPrefijo) return null

  const obtenerCoincidenciaUnica = (codigo) => {
    const coincidencias = articulos.filter(
      (articulo) => normalizarCodigoBusqueda(articulo?.codigo) === codigo,
    )
    return coincidencias.length === 1 ? coincidencias[0] : null
  }

  return {
    codigoLeido,
    completo: obtenerCoincidenciaUnica(codigoLeido),
    sinPrefijo: obtenerCoincidenciaUnica(codigoSinPrefijo),
  }
}

export function obtenerArticuloPorCodigoEscaneado(articulos, valor) {
  const terminoBusqueda = normalizarCodigoBusqueda(valor)
  if (!terminoBusqueda || !Array.isArray(articulos)) return null

  const buscarExacto = (codigoBuscado) =>
    articulos.filter(
      (articulo) => normalizarCodigoBusqueda(articulo?.codigo) === codigoBuscado,
    )

  const codigosParaProbar = [terminoBusqueda]
  const terminoSinPrefijo = quitarPrefijoEscanerChino(terminoBusqueda)
  if (terminoSinPrefijo !== terminoBusqueda) {
    codigosParaProbar.push(terminoSinPrefijo)
  }

  for (const codigoParaProbar of codigosParaProbar) {
    const coincidenciasExactas = buscarExacto(codigoParaProbar)
    if (coincidenciasExactas.length === 1) {
      return coincidenciasExactas[0]
    }
  }

  const coincidenciasPorCodigoCompleto = articulos.filter((articulo) => {
    const codigoArticulo = normalizarCodigoBusqueda(articulo?.codigo)
    return codigoArticulo && terminoSinPrefijo.startsWith(codigoArticulo)
  })

  return coincidenciasPorCodigoCompleto.length === 1 ? coincidenciasPorCodigoCompleto[0] : null
}
