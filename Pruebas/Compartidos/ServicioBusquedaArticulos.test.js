import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buscarArticulos,
  buscarArticulosParaListado,
  obtenerArticuloExacto,
  resolverBusquedaArticuloConPrefijo,
} from '../../src/components/Logica/Compartidos/ServicioBusquedaArticulos.js'
import { obtenerCoincidenciasExactasConPrefijo, obtenerArticuloPorCodigoEscaneado } from '../../src/components/Logica/Compartidos/CodigoEscaner.js'

const articulos = [
  { codigo: 'MAX-100', nombre: 'TABLERO MAX DELANTERO' },
  { codigo: 'MAX-200', nombre: 'TABLERO MAX TRASERO' },
  { codigo: 'MAR-100', nombre: 'TABLERO MARCH DELANTERO' },
  { codigo: 'FAR-100', nombre: 'FARO DELANTERO DERECHO MAX' },
  { codigo: 'FAR-200', nombre: 'FARO TRASERO IZQUIERDO MAX' },
]

function obtenerCodigos(busqueda, contextoBusqueda = '') {
  return buscarArticulos({ articulos, busqueda, contextoBusqueda }).map(
    ({ articulo }) => articulo.codigo,
  )
}

test('busca fragmentos cortos después de tres caracteres totales', () => {
  assert.deepEqual(obtenerCodigos('MAX TA').sort(), ['MAX-100', 'MAX-200'])
})

test('busca las palabras en cualquier orden', () => {
  assert.deepEqual(obtenerCodigos('TA MAX').sort(), ['MAX-100', 'MAX-200'])
})

test('acepta un fragmento de una letra si la búsqueda completa ya es válida', () => {
  assert.deepEqual(obtenerCodigos('MAX T').sort(), ['FAR-200', 'MAX-100', 'MAX-200'])
})

test('conserva abreviaciones y fragmentos combinados', () => {
  assert.deepEqual(obtenerCodigos('FAR DER'), ['FAR-100'])
})

test('mantiene el filtro por contexto', () => {
  assert.deepEqual(obtenerCodigos('TAB', 'TRAS'), ['MAX-200'])
})

test('encuentra la descripción exacta y el prefijo del código aunque el contexto sea distinto', () => {
  const amortiguador = {
    codigo: 'PX1103211',
    nombre: 'AMORTIGUADOR DEL. IZQ. PX110 125F',
  }
  const catalogo = [amortiguador, { codigo: 'PX1103210', nombre: 'RETEN HORQUILLA PX110' }]
  const buscar = (busqueda) => buscarArticulos({
    articulos: catalogo,
    busqueda,
    contextoBusqueda: 'YAMAHA',
  }).map(({ articulo }) => articulo.codigo)
  assert.deepEqual(buscar(amortiguador.nombre), ['PX1103211'])
  assert.deepEqual(buscar('PX110321'), ['PX1103211', 'PX1103210'])
  assert.deepEqual(buscar('AMORTIGUADOR DELANTERO'), [])
  assert.equal(obtenerArticuloExacto({ articulos: catalogo, busqueda: amortiguador.nombre, contextoBusqueda: 'YAMAHA' }), amortiguador)
})

test('mantiene prioridad y reconocimiento de código exacto', () => {
  const resultados = buscarArticulos({ articulos, busqueda: 'MAX-100' })
  assert.equal(resultados.length, 1)
  assert.equal(resultados[0].articulo.codigo, 'MAX-100')
  assert.equal(resultados[0].tipoCoincidencia, 'codigo-escaneado')
})

test('mantiene la resolución exacta utilizada al presionar Enter', () => {
  assert.equal(
    obtenerArticuloExacto({ articulos, busqueda: 'TABLERO MAX DELANTERO' })?.codigo,
    'MAX-100',
  )
})

test('ofrece primero el código completo y luego su variante corta para todos los prefijos admitidos', () => {
  const articulos = []
  const prefijos = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06']
  for (const prefijo of prefijos) {
    const codigoCorto = `${prefijo.slice(-1)}00123`
    articulos.push({ codigo: `${prefijo}${codigoCorto}`, nombre: `COMPLETO ${prefijo}` })
    articulos.push({ codigo: codigoCorto, nombre: `CORTO ${prefijo}` })
    const resultados = buscarArticulos({ articulos, busqueda: `${prefijo}${codigoCorto}`, elegirCodigoConPrefijo: true })
    assert.deepEqual(resultados.map(({ articulo }) => articulo.codigo), [`${prefijo}${codigoCorto}`, codigoCorto])
    assert.ok(resultados.every(({ tipoCoincidencia }) => tipoCoincidencia === 'codigo-con-prefijo-ambiguo'))
  }
})

test('la resolución del prefijo solo considera códigos completos y únicos', () => {
  const articulos = [
    { codigo: 'P06123456', nombre: 'ARTÍCULO COMPLETO' },
    { codigo: '123456', nombre: 'ARTÍCULO CORTO' },
    { codigo: 'P02SOLO', nombre: 'SOLO COMPLETO' },
  ]
  assert.deepEqual(
    resolverBusquedaArticuloConPrefijo({ articulos, busqueda: ' P06123456 ' }).opciones.map(({ codigo }) => codigo),
    ['P06123456', '123456'],
  )
  assert.deepEqual(
    resolverBusquedaArticuloConPrefijo({ articulos, busqueda: 'P02SOLO' }).opciones.map(({ codigo }) => codigo),
    ['P02SOLO'],
  )
  assert.deepEqual(
    resolverBusquedaArticuloConPrefijo({ articulos: [{ codigo: '123456', nombre: 'SOLO CORTO' }], busqueda: 'P06123456' })
      .opciones.map(({ codigo }) => codigo),
    ['123456'],
  )
  assert.deepEqual(resolverBusquedaArticuloConPrefijo({ articulos, busqueda: 'P06SINCOINCIDENCIA' }).opciones, [])
  assert.deepEqual(resolverBusquedaArticuloConPrefijo({ articulos, busqueda: 'P07X' }).opciones, [])
  assert.deepEqual(resolverBusquedaArticuloConPrefijo({ articulos, busqueda: '12P06123456' }).opciones, [])
  assert.deepEqual(resolverBusquedaArticuloConPrefijo({ articulos, busqueda: 'P01' }).opciones, [])
  assert.equal(buscarArticulos({ articulos, busqueda: 'P06123456' })[0].articulo.codigo, 'P06123456')
})

test('la resolución normaliza entrada y no filtra códigos exactos por contexto ni por límite', () => {
  const completo = { codigo: 'P06123456', nombre: 'COMPLETO' }
  const corto = { codigo: '123456', nombre: 'CORTO' }
  const resultados = buscarArticulos({
    articulos: [completo, corto],
    busqueda: ' p06123456 ',
    contextoBusqueda: 'CONTEXTO INCOMPATIBLE',
    limiteResultados: 1,
    elegirCodigoConPrefijo: true,
  })

  assert.deepEqual(resultados.map(({ articulo }) => articulo), [completo, corto])
  assert.ok(resultados.every(({ tipoCoincidencia }) => tipoCoincidencia === 'codigo-con-prefijo-ambiguo'))
})

test('la regla admite solo P01 a P06 al inicio y exige texto después del prefijo', () => {
  for (const prefijo of ['P00', 'P07', 'P08', 'P09']) {
    assert.equal(obtenerCoincidenciasExactasConPrefijo([], `${prefijo}123`), null)
  }
  assert.equal(obtenerCoincidenciasExactasConPrefijo([], '123456'), null)
  assert.equal(obtenerCoincidenciasExactasConPrefijo([], '12P06123456'), null)
  assert.equal(obtenerCoincidenciasExactasConPrefijo([], 'P01'), null)
})

test('la variante quita un único prefijo y conserva guiones, ceros y mayúsculas normalizadas', () => {
  const completo = { codigo: 'P06P0600123-A', nombre: 'COMPLETO' }
  const corto = { codigo: 'P0600123-A', nombre: 'CORTO' }
  const conGuion = { codigo: 'P06-00123', nombre: 'CON GUION' }
  const sinGuion = { codigo: '-00123', nombre: 'SIN PREFIJO' }

  assert.deepEqual(
    resolverBusquedaArticuloConPrefijo({ articulos: [completo, corto], busqueda: ' p06p0600123-a ' })
      .opciones.map(({ codigo }) => codigo),
    ['P06P0600123-A', 'P0600123-A'],
  )
  assert.deepEqual(
    resolverBusquedaArticuloConPrefijo({ articulos: [conGuion, sinGuion], busqueda: 'p06-00123' })
      .opciones.map(({ codigo }) => codigo),
    ['P06-00123', '-00123'],
  )
})

test('la regla omite una variante duplicada y conserva el fallback cuando no hay coincidencias únicas', () => {
  const completoDuplicado = [
    { codigo: 'P06123456', nombre: 'COMPLETO A' },
    { codigo: 'P06123456', nombre: 'COMPLETO B' },
    { codigo: '123456', nombre: 'CORTO ÚNICO' },
  ]
  assert.deepEqual(
    resolverBusquedaArticuloConPrefijo({ articulos: completoDuplicado, busqueda: 'P06123456' })
      .opciones.map(({ codigo }) => codigo),
    ['123456'],
  )

  const duplicados = [
    { codigo: 'P06123456', nombre: 'COMPLETO A' },
    { codigo: 'P06123456', nombre: 'COMPLETO B' },
    { codigo: '123456', nombre: 'CORTO A' },
    { codigo: '123456', nombre: 'CORTO B' },
  ]
  assert.deepEqual(resolverBusquedaArticuloConPrefijo({ articulos: duplicados, busqueda: 'P06123456' }).opciones, [])
  assert.equal(obtenerArticuloPorCodigoEscaneado(duplicados, 'P06123456'), null)

  const soloFallback = [{ codigo: 'ABC', nombre: 'ARTÍCULO DEL FALLBACK' }]
  assert.deepEqual(
    buscarArticulos({ articulos: soloFallback, busqueda: 'P06ABC', elegirCodigoConPrefijo: true })
      .map(({ articulo }) => articulo.codigo),
    ['ABC'],
  )
})

test('el modo desactivado conserva la prioridad anterior del código P06 completo', () => {
  const completo = { codigo: 'P06123456', nombre: 'COMPLETO' }
  const corto = { codigo: '123456', nombre: 'CORTO' }
  const resultado = buscarArticulos({ articulos: [completo, corto], busqueda: 'P06123456' })

  assert.equal(resultado.length, 1)
  assert.equal(resultado[0].articulo, completo)
  assert.equal(resultado[0].tipoCoincidencia, 'codigo-escaneado')
})

test('actualiza los datos preparados si cambia un artículo', () => {
  const articulo = { codigo: 'CAM-1', nombre: 'PARAGOLPE HONDA' }
  assert.equal(buscarArticulos({ articulos: [articulo], busqueda: 'HON' }).length, 1)
  articulo.nombre = 'PARAGOLPE YAMAHA'
  assert.equal(buscarArticulos({ articulos: [articulo], busqueda: 'HON' }).length, 0)
  assert.equal(buscarArticulos({ articulos: [articulo], busqueda: 'YAM' }).length, 1)
})

test('la búsqueda masiva usa la misma lógica sin limitar la cantidad', () => {
  const catalogo = Array.from({ length: 60 }, (_, indice) => ({
    codigo: `ART-${indice}`,
    nombre: `REPUESTO MAX${indice}`,
  }))
  catalogo.push({ codigo: 'MAX-CODIGO', nombre: 'REPUESTO PARA OTRA MOTO' })
  catalogo.push({ codigo: 'MAX-110', nombre: 'REPUESTO MAX110' })
  catalogo.push({ codigo: 'MAX-125', nombre: 'REPUESTO MAX125' })
  catalogo.push({ codigo: 'MAX-S', nombre: 'REPUESTO MAX S' })
  catalogo.push({ codigo: 'MAXS', nombre: 'REPUESTO MAXS' })

  const resultados = buscarArticulosParaListado(catalogo, 'max')
  assert.equal(resultados.length, 65)
  assert.equal(resultados.some((articulo) => articulo.codigo === 'MAX-CODIGO'), true)
  assert.equal(resultados.some((articulo) => articulo.codigo === 'MAX-110'), true)
  assert.equal(resultados.some((articulo) => articulo.codigo === 'MAX-125'), true)
  assert.equal(resultados.some((articulo) => articulo.codigo === 'MAX-S'), true)
  assert.equal(resultados.some((articulo) => articulo.codigo === 'MAXS'), true)
})

test('la búsqueda masiva encuentra palabras en cualquier orden y respeta el contexto', () => {
  const catalogo = [
    { codigo: 'RKS-1', nombre: 'MANILLAR RKS 125S' },
    { codigo: 'RKS-2', nombre: 'ABRAZADERA MANILLAR INF. RKS 125S' },
    { codigo: 'OTRO', nombre: 'MANILLAR MAX 125S' },
  ]
  assert.deepEqual(
    buscarArticulosParaListado(catalogo, 'RKS manillar').map((articulo) => articulo.codigo),
    buscarArticulosParaListado(catalogo, 'manillar RKS').map((articulo) => articulo.codigo),
  )
  assert.equal(buscarArticulosParaListado(catalogo, 'RKS manillar').length, 2)
  assert.deepEqual(
    buscarArticulosParaListado(catalogo, 'RKS manillar', 'INF').map((articulo) => articulo.codigo),
    ['RKS-2'],
  )
})
