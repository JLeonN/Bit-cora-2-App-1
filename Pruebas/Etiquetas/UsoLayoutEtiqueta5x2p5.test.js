import test from 'node:test'
import assert from 'node:assert/strict'
import { jsPDF } from 'jspdf'
import { calcularLayoutEtiqueta5x2p5 } from '../../src/components/Logica/Etiquetas/UsoLayoutEtiqueta5x2p5.js'
import { configuracionEtiqueta5x2p5 as configuracion } from '../../src/components/Logica/Etiquetas/ConfiguracionesDeEtiquetas/ConfiguracionEtiqueta5x2p5.js'

test('página horizontal de 50 × 25 mm con margen interior inicial de 3 mm', () => {
  const layout = calcularLayoutEtiqueta5x2p5({ etiqueta: { codigo: ' a123 ', descripcion: 'Texto' }, configuracion })
  assert.deepEqual([configuracion.pagina.ancho, configuracion.pagina.alto], [50, 25])
  assert.equal(configuracion.pagina.margenes.todos, 3)
  assert.equal(layout.codigo.texto, 'A123')
  assert.equal(layout.codigoBarra.posicionX, 5)
  assert.equal(layout.codigoBarra.ancho, 40)
  assert.equal(layout.codigoBarra.alto, 6)
  assert.ok(layout.codigoBarra.posicionY + layout.codigoBarra.alto < configuracion.descripcion.inicioY)
  assert.ok(layout.codigoBarra.posicionX >= 3)
  assert.ok(layout.codigoBarra.posicionX + layout.codigoBarra.ancho <= 47)
  assert.ok(Math.abs(layout.codigo.posicionY - layout.codigo.tamanoPt * 0.352777778 * 0.79 - 3) < 0.000001)
  assert.equal(layout.ubicacion.posicionX, 3)
  assert.equal(layout.ubicacion.posicionY, 22)
})

test('solo dibuja cuatro renglones y conserva la descripción original', () => {
  const descripcion = 'Uno  dos\n\nTres\nCuatro\nCinco'
  const etiqueta = { codigo: 'A123', descripcion }
  const layout = calcularLayoutEtiqueta5x2p5({ etiqueta, configuracion })
  assert.deepEqual(layout.descripcion.lineas.map((linea) => linea.texto), ['UNO  DOS', '', 'TRES', 'CUATRO'])
  assert.equal(etiqueta.descripcion, descripcion)
})

test('ajusta letra automáticamente por ancho y cantidad de renglones', () => {
  const unaLinea = calcularLayoutEtiqueta5x2p5({ etiqueta: { descripcion: 'ALARMA' }, configuracion })
  const cuatroLineas = calcularLayoutEtiqueta5x2p5({ etiqueta: { descripcion: 'ALARMA\nALARMA\nALARMA\nALARMA' }, configuracion })
  const muyLarga = calcularLayoutEtiqueta5x2p5({ etiqueta: { codigo: 'A'.repeat(100), descripcion: 'A'.repeat(120) }, configuracion })
  assert.ok(unaLinea.descripcion.tamanoPt > cuatroLineas.descripcion.tamanoPt)
  assert.ok(muyLarga.descripcion.tamanoPt < 4)
  const pdf = new jsPDF({ unit: 'mm' })
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(muyLarga.descripcion.lineas[0].tamanoPt)
  assert.ok(pdf.getTextWidth(muyLarga.descripcion.lineas[0].texto) <= 44)
  assert.ok(muyLarga.codigo.tamanoPt < 4)
})

test('el código largo cabe en una línea del PDF sin invadir las barras', () => {
  const codigo = 'AMORTIGUADORPX125DELANTERO'
  const layout = calcularLayoutEtiqueta5x2p5({ etiqueta: { codigo }, configuracion })
  const pdf = new jsPDF({ unit: 'mm' })
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(layout.codigo.tamanoPt)
  assert.ok(pdf.getTextWidth(codigo) < 44)
  assert.ok(layout.codigo.posicionY < layout.codigoBarra.posicionY)
})

test('una descripción corta no se divide en líneas inesperadas en el PDF', () => {
  const descripcion = 'PRUEBA LARGA'
  const layout = calcularLayoutEtiqueta5x2p5({ etiqueta: { descripcion }, configuracion })
  const pdf = new jsPDF({ unit: 'mm' })
  pdf.setFont('helvetica', 'bold')
  pdf.setFontSize(layout.descripcion.lineas[0].tamanoPt)
  assert.equal(layout.descripcion.lineas.length, 1)
  assert.ok(pdf.getTextWidth(descripcion) <= 44)
})

test('tamaño manual y Auto quedan independientes', () => {
  const manual = calcularLayoutEtiqueta5x2p5({ etiqueta: { codigo: 'A123', descripcion: 'ALARMA', tamanoDescripcionPt: 32 }, configuracion })
  const automatico = calcularLayoutEtiqueta5x2p5({ etiqueta: { codigo: 'A123', descripcion: 'ALARMA', tamanoDescripcionPt: null }, configuracion })
  assert.equal(manual.descripcion.tamanoPt, 32)
  assert.ok(automatico.descripcion.tamanoPt < 32)
  assert.equal(calcularLayoutEtiqueta5x2p5({ etiqueta: { tamanoDescripcionPt: 50 }, configuracion }).descripcion.tamanoPt, 40)
  assert.equal(calcularLayoutEtiqueta5x2p5({ etiqueta: { tamanoDescripcionPt: 1 }, configuracion }).descripcion.tamanoPt, 2)
})

test('sin código conserva los saltos y escala los renglones con el tamaño manual', () => {
  const descripcion = 'PRUEBA\nTEXTO EN VARIAS LINEAS\nUNO\nDOS\nTRES'
  const automatico = calcularLayoutEtiqueta5x2p5({ etiqueta: { descripcion }, configuracion })
  const manual = calcularLayoutEtiqueta5x2p5({ etiqueta: { descripcion, tamanoDescripcionPt: 20 }, configuracion })
  const pdf = new jsPDF({ unit: 'mm' })
  pdf.setFont('helvetica', 'bold')
  assert.deepEqual(automatico.descripcion.lineas.map((linea) => linea.texto), descripcion.split('\n'))
  assert.equal(manual.descripcion.tamanoPt, 20)
  for (const linea of automatico.descripcion.lineas) {
    pdf.setFontSize(linea.tamanoPt)
    assert.ok(pdf.getTextWidth(linea.texto) <= 44)
  }
  assert.ok(manual.descripcion.lineas[1].tamanoPt > automatico.descripcion.lineas[1].tamanoPt)
})
