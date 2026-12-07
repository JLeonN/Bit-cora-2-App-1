<template>
  <section class="formulario-listado">
    <div v-if="baseDatosCargada" class="formulario formulario-ubicacion">
      <div class="contenedor-principal-formulario">
        <div class="ubicacion-campo ubicacion-campo-con-buscador">
          <div class="control-autoseleccion-articulo">
            <q-toggle
              :model-value="modoBusqueda === 'coincidencias'"
              color="primary"
              dense
              label="Búsqueda masiva"
              :disable="busquedaDeshabilitada"
              @update:model-value="cambiarModoBusqueda($event ? 'coincidencias' : 'manual')"
            />
            <button
              type="button"
              class="boton-info-autoseleccion"
              :title="mostrarAyudaModo ? 'Ocultar explicación' : 'Ver cómo funciona la búsqueda masiva'"
              :aria-label="mostrarAyudaModo ? 'Ocultar explicación' : 'Ver cómo funciona la búsqueda masiva'"
              :aria-expanded="mostrarAyudaModo"
              @click="mostrarAyudaModo = !mostrarAyudaModo"
            >
              <IconInfoCircle :size="18" :stroke="2" />
            </button>
          </div>
          <div v-if="mostrarAyudaModo" class="ayuda-autoseleccion" role="note">
            <p class="texto-ayuda-autoseleccion">
              Activala para buscar todos los artículos que coincidan con las palabras escritas, en cualquier orden. Después tocá “Agregar” para incorporarlos al listado abierto. Si un artículo ya está en ese listado, no se agrega otra vez.
            </p>
          </div>
          <CampoContextoArticulo
            id-campo="contexto-listado"
            :model-value="contextoBusqueda"
            :deshabilitado="busquedaDeshabilitada"
            :identificador-destino="identificadorDestino"
            @update:model-value="emit('actualizar-contexto', $event)"
          />
          <!-- Capitana Bita se conserva implementada, pero permanece oculta porque por el momento no se utilizará. -->
          <EntradaCapitanaBita
            v-if="MOSTRAR_CAPITANA_BITA"
            ref="entradaCapitanaBitaRef"
            :contexto-busqueda="contextoBusqueda"
            :deshabilitado="busquedaDeshabilitada"
            :identificador-destino="identificadorDestino"
            @resultado-procesado="emit('resultado-capitana-bita', $event)"
            @estado-interaccion="estadoInteraccionCapitanaBita = $event"
          />
          <ControlAutoseleccionArticulo
            v-if="modoBusqueda === 'manual'"
            :model-value="autoseleccionArticuloHabilitada"
            texto-ayuda="Cuando está activada, si la búsqueda encuentra un solo artículo, se agrega automáticamente al listado. Si está desactivada, podrás elegirlo manualmente desde la lista. Se recomienda activarla con lectores de códigos de barras tipo pistola."
            @update:model-value="cambiarAutoseleccionArticulo"
          />
          <div class="fila-codigo-camara">
            <div class="contenedor-input-codigo">
              <input
                ref="inputBusquedaRef"
                v-model="busquedaArticulo"
                class="campo-entrada-formulario"
                :class="{ 'campo-agregado-listado': mostrarPulsoAgregado }"
                type="text"
                placeholder="Código o descripción del artículo"
                :disabled="busquedaDeshabilitada"
                @focus="mostrarBuscador = modoBusqueda === 'manual'"
                @blur="ocultarBuscadorConDemora"
                @input="normalizarBusqueda"
                @keydown="manejarDobleEspacio"
                @keyup.enter="resolverBusqueda"
              />
              <button
                v-if="busquedaArticulo"
                type="button"
                class="boton-copiar-codigo"
                title="Copiar texto"
                :disabled="busquedaDeshabilitada"
                @click="copiarBusquedaActual"
              >
                <IconCopy :size="16" />
              </button>
              <BuscadorArticulos
                v-if="modoBusqueda === 'manual' && mostrarBuscador && busquedaArticulo.length >= 3"
                :busqueda="busquedaArticulo"
                :contexto-busqueda="contextoBusqueda"
                :permitir-agregar-inexistente="true"
                @articulo-seleccionado="seleccionarArticulo"
                @estado-busqueda="manejarEstadoBuscador"
              />
            </div>
          </div>
          <div v-if="modoBusqueda === 'coincidencias'" class="resultado-coincidencias-listado" aria-live="polite">
            <p v-if="busquedaArticulo.trim().length < 3">Escribí al menos 3 caracteres para buscar.</p>
            <template v-else>
              <div class="resumen-coincidencias-listado">
                <strong class="total-coincidencias-listado">
                  {{ articulosCoincidentes.length }} {{ articulosCoincidentes.length === 1 ? 'artículo encontrado' : 'artículos encontrados' }}
                </strong>
                <div v-if="cantidadExistentes" class="detalle-coincidencias-listado">
                  <span><strong>{{ cantidadNuevos }}</strong> para agregar</span>
                  <span><strong>{{ cantidadExistentes }}</strong> ya en el listado</span>
                </div>
              </div>
              <button
                v-if="cantidadNuevos"
                type="button"
                class="boton-agregar-coincidencias"
                :disabled="busquedaDeshabilitada"
                @click="agregarCoincidencias"
              >
                Agregar {{ cantidadNuevos }} al listado abierto
              </button>
            </template>
          </div>
          <div v-else class="acciones-entrada-listado">
            <button
              type="button"
              class="boton-accion-entrada-listado boton-importar-excel-listado"
              :disabled="busquedaDeshabilitada || importandoExcel"
              @click="seleccionarExcelListado"
            >
              <IconLoader2 v-if="importandoExcel" :size="21" class="icono-girando" />
              <IconFileSpreadsheet v-else :size="21" :stroke="2" />
              <span>{{ importandoExcel ? 'Procesando…' : 'Cargar Excel' }}</span>
            </button>
            <button
              type="button"
              class="boton-accion-entrada-listado boton-escanear-listado"
              title="Escanear con cámara"
              :disabled="busquedaDeshabilitada || importandoExcel"
              @click="abrirCamara"
            >
              <IconCamera :size="21" :stroke="2" />
              <span>Escanear</span>
            </button>
          </div>
          <input
            ref="inputExcelListadoRef"
            class="input-excel-listado-oculto"
            type="file"
            accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            :disabled="busquedaDeshabilitada || importandoExcel"
            @change="manejarArchivoExcelSeleccionado"
          />
          <div v-if="confirmacionAgregado" class="aviso-articulo-agregado" role="status" aria-live="polite">
            <IconCheck :size="21" :stroke="2.5" />
            <div class="datos-articulo-agregado">
              <strong>Agregado al listado</strong>
              <span>{{ confirmacionAgregado.nombre }}</span>
              <small>{{ confirmacionAgregado.codigo }}</small>
            </div>
          </div>
          <div
            v-if="articuloRepetido"
            class="aviso-articulo-repetido"
            role="alert"
            aria-live="polite"
          >
            <div class="datos-articulo-repetido">
              <strong>{{ articuloRepetido.nombre }}</strong>
              <span>{{ articuloRepetido.codigo }}</span>
            </div>
            <p>
              Este artículo ya aparece en {{ textoLineasRepetidas }}. ¿Querés agregarlo igualmente?
            </p>
            <div class="acciones-articulo-repetido">
              <button
                type="button"
                class="boton-confirmar-repetido"
                @click="emit('confirmar-repetido')"
              >
                Sí, agregar
              </button>
              <button
                type="button"
                class="boton-cancelar-repetido"
                @click="emit('cancelar-repetido')"
              >
                No
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <CamaraEscaneo
      v-if="mostrarCamara"
      @finalizar="procesarEscaneo"
      @cancelar="cerrarCamara"
      @modal-abierto="emit('modal-abierto')"
      @modal-cerrado="emit('modal-cerrado')"
    />
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { IconCamera, IconCheck, IconCopy, IconFileSpreadsheet, IconInfoCircle, IconLoader2 } from '@tabler/icons-vue'
import BuscadorArticulos from '../Compartidos/BuscadorArticulos.vue'
import CampoContextoArticulo from '../Compartidos/CampoContextoArticulo.vue'
import CamaraEscaneo from '../Ubicaciones/CamaraEscaneo.vue'
import ControlAutoseleccionArticulo from '../Compartidos/ControlAutoseleccionArticulo.vue'
import EntradaCapitanaBita from '../CapitanaBita/EntradaCapitanaBita.vue'
import { obtenerArticulosCargados } from '../../BaseDeDatos/LectorExcel.js'
import { normalizarCodigoBusqueda } from '../Compartidos/CodigoEscaner.js'
import {
  guardarAutoseleccionArticulo,
  obtenerAutoseleccionArticulo,
} from '../Ubicaciones/recordarUltimaTipografia.js'
import { buscarArticulosParaListado, obtenerArticuloExacto } from '../Compartidos/ServicioBusquedaArticulos.js'
import { normalizarInputPreservandoCursor } from '../Compartidos/NormalizarInputCursor.js'
import {
  manejarDobleEspacioInput,
  normalizarInputArticulo,
} from '../Compartidos/InputArticuloInteligente.js'
import { usarTextoCopiadoInput } from '../Compartidos/UsoTextoCopiadoInput.js'

// Cambiar a true cuando se decida volver a habilitar Capitana Bita en Listados.
const MOSTRAR_CAPITANA_BITA = false
const props = defineProps({
  deshabilitado: { type: Boolean, default: false },
  contextoBusqueda: { type: String, default: '' },
  articuloRepetido: { type: Object, default: null },
  lineasRepetidas: { type: Array, default: () => [] },
  identificadorDestino: { type: String, default: '' },
  importandoExcel: { type: Boolean, default: false },
  codigosListado: { type: Array, default: () => [] },
})
const emit = defineEmits([
  'articulo-seleccionado',
  'modal-abierto',
  'modal-cerrado',
  'confirmar-repetido',
  'cancelar-repetido',
  'actualizar-contexto',
  'resultado-capitana-bita',
  'archivo-excel-seleccionado',
  'agregar-coincidencias',
])
const busquedaArticulo = ref('')
const modoBusqueda = ref('manual')
const mostrarAyudaModo = ref(false)
const mostrarBuscador = ref(false)
const mostrarCamara = ref(false)
const estadoBusqueda = ref({ articuloUnico: null })
const baseDatosCargada = ref(false)
const inputBusquedaRef = ref(null)
const autoseleccionArticuloHabilitada = ref(false)
const ultimoEspacioTiempo = ref(0)
const entradaCapitanaBitaRef = ref(null)
const inputExcelListadoRef = ref(null)
const confirmacionAgregado = ref(null)
const mostrarPulsoAgregado = ref(false)
let temporizadorConfirmacion = null
const estadoInteraccionCapitanaBita = ref({
  grabando: false,
  procesando: false,
  capturandoImagen: false,
  menuImagenAbierto: false,
})
const { copiarTextoActual, limpiarTextoCopiado, obtenerTextoCopiado } =
  usarTextoCopiadoInput('FormularioListado')
const busquedaDeshabilitada = computed(() => props.deshabilitado || Boolean(props.articuloRepetido))
const articulosCoincidentes = computed(() => {
  if (!baseDatosCargada.value || modoBusqueda.value !== 'coincidencias') return []
  if (busquedaArticulo.value.trim().length < 3) return []
  return buscarArticulosParaListado(
    obtenerArticulosCargados(),
    busquedaArticulo.value,
    props.contextoBusqueda,
  )
})
const codigosExistentes = computed(() => new Set(props.codigosListado.map(normalizarCodigoBusqueda)))
const articulosNuevos = computed(() => {
  const codigosEncontrados = new Set(codigosExistentes.value)
  return articulosCoincidentes.value.filter((articulo) => {
    const codigo = normalizarCodigoBusqueda(articulo.codigo)
    if (!codigo || codigosEncontrados.has(codigo)) return false
    codigosEncontrados.add(codigo)
    return true
  })
})
const cantidadNuevos = computed(() => articulosNuevos.value.length)
const cantidadExistentes = computed(() => articulosCoincidentes.value.length - cantidadNuevos.value)
const textoLineasRepetidas = computed(() => {
  const lineas = props.lineasRepetidas
  if (lineas.length === 1) return `la línea ${lineas[0]}`
  const ultimaLinea = lineas.at(-1)
  return `las líneas ${lineas.slice(0, -1).join(', ')} y ${ultimaLinea}`
})

function establecerBaseCargada(cargada) {
  baseDatosCargada.value = Boolean(cargada)
}

function normalizarBusqueda(evento) {
  normalizarInputPreservandoCursor({
    evento,
    normalizarValor: normalizarInputArticulo,
    asignarValor: (valor) => {
      busquedaArticulo.value = valor
    },
    referenciaInput: inputBusquedaRef,
  })
  mostrarBuscador.value = modoBusqueda.value === 'manual'
}

function cambiarModoBusqueda(modo) {
  if (busquedaDeshabilitada.value || modoBusqueda.value === modo) return
  modoBusqueda.value = modo
  mostrarBuscador.value = false
  estadoBusqueda.value = { articuloUnico: null }
  void enfocarBusqueda()
}

function agregarCoincidencias() {
  if (busquedaDeshabilitada.value || cantidadNuevos.value === 0) return
  emit('agregar-coincidencias', {
    articulos: articulosNuevos.value,
    totalCoincidencias: articulosCoincidentes.value.length,
    identificadorDestino: props.identificadorDestino,
  })
}

function manejarDobleEspacio(evento) {
  ultimoEspacioTiempo.value = manejarDobleEspacioInput({
    evento,
    valorActual: busquedaArticulo.value,
    asignarValor: (valor) => {
      busquedaArticulo.value = valor
    },
    referenciaInput: inputBusquedaRef,
    ultimoEspacioTiempo: ultimoEspacioTiempo.value,
  })
}

function manejarEstadoBuscador(estado) {
  estadoBusqueda.value = estado || { articuloUnico: null }
  if (autoseleccionArticuloHabilitada.value && estado?.articuloUnico) {
    seleccionarArticulo(estado.articuloUnico)
  }
}

async function cambiarAutoseleccionArticulo(habilitada) {
  autoseleccionArticuloHabilitada.value = Boolean(habilitada)
  await guardarAutoseleccionArticulo(autoseleccionArticuloHabilitada.value)
  if (autoseleccionArticuloHabilitada.value) manejarEstadoBuscador(estadoBusqueda.value)
}

function resolverBusqueda(valor = busquedaArticulo.value) {
  if (modoBusqueda.value !== 'manual') return
  const articuloExacto = obtenerArticuloExacto({
    articulos: obtenerArticulosCargados(),
    busqueda: valor,
    contextoBusqueda: props.contextoBusqueda,
  })
  if (articuloExacto) {
    seleccionarArticulo(articuloExacto)
    return
  }
  if (estadoBusqueda.value?.articuloUnico) seleccionarArticulo(estadoBusqueda.value.articuloUnico)
}

async function copiarBusquedaActual() {
  await copiarTextoActual(busquedaArticulo.value)
}

function seleccionarArticulo(articulo) {
  if (modoBusqueda.value !== 'manual') return
  window.clearTimeout(temporizadorConfirmacion)
  confirmacionAgregado.value = null
  mostrarPulsoAgregado.value = false
  emit('articulo-seleccionado', articulo)
  busquedaArticulo.value = obtenerTextoCopiado()
  mostrarBuscador.value = false
  enfocarBusqueda()
}

function procesarEscaneo(codigos) {
  cerrarCamara()
  if (!Array.isArray(codigos)) return
  const articulos = codigos.map((codigo) => obtenerArticuloExacto({
    articulos: obtenerArticulosCargados(),
    busqueda: codigo,
  }) || { codigo, nombre: 'Artículo inexistente', inexistente: true })
  if (!articulos.length) return
  emit('agregar-coincidencias', {
    articulos,
    totalCoincidencias: articulos.length,
    identificadorDestino: props.identificadorDestino,
    desdeCamara: true,
  })
}

function abrirCamara() {
  mostrarBuscador.value = false
  mostrarCamara.value = true
}

function seleccionarExcelListado() {
  if (busquedaDeshabilitada.value || props.importandoExcel || !inputExcelListadoRef.value) return
  inputExcelListadoRef.value.value = ''
  inputExcelListadoRef.value.click()
}

function manejarArchivoExcelSeleccionado(evento) {
  const archivo = evento.target?.files?.[0]
  if (archivo) emit('archivo-excel-seleccionado', archivo)
}

function cerrarCamara() {
  mostrarCamara.value = false
}

function ocultarBuscadorConDemora() {
  window.setTimeout(() => {
    mostrarBuscador.value = false
  }, 180)
}

async function enfocarBusqueda() {
  await nextTick()
  inputBusquedaRef.value?.focus()
}

async function mostrarConfirmacionAgregado(articulo) {
  window.clearTimeout(temporizadorConfirmacion)
  mostrarPulsoAgregado.value = false
  confirmacionAgregado.value = {
    nombre: String(articulo.nombre || articulo.descripcion || 'Artículo sin nombre').trim(),
    codigo: String(articulo.codigo || '').trim(),
  }
  await nextTick()
  mostrarPulsoAgregado.value = true
  temporizadorConfirmacion = window.setTimeout(() => {
    confirmacionAgregado.value = null
    mostrarPulsoAgregado.value = false
  }, 3000)
}

async function limpiarBusqueda({ descartarTextoCopiado = false } = {}) {
  busquedaArticulo.value = ''
  mostrarBuscador.value = false
  estadoBusqueda.value = { articuloUnico: null }
  if (descartarTextoCopiado) limpiarTextoCopiado()
  await enfocarBusqueda()
}

function cerrarInteraccion() {
  if (
    estadoInteraccionCapitanaBita.value.grabando ||
    estadoInteraccionCapitanaBita.value.capturandoImagen ||
    estadoInteraccionCapitanaBita.value.menuImagenAbierto
  ) {
    void entradaCapitanaBitaRef.value?.cerrarInteraccion?.()
    return true
  }
  if (mostrarCamara.value) {
    cerrarCamara()
    return true
  }
  if (mostrarBuscador.value) {
    mostrarBuscador.value = false
    return true
  }
  if (props.articuloRepetido) {
    emit('cancelar-repetido')
    return true
  }
  return false
}

onMounted(async () => {
  autoseleccionArticuloHabilitada.value = await obtenerAutoseleccionArticulo()
})
onUnmounted(() => window.clearTimeout(temporizadorConfirmacion))

defineExpose({ cerrarInteraccion, enfocarBusqueda, establecerBaseCargada, limpiarBusqueda, mostrarConfirmacionAgregado })
</script>

<style scoped>
.formulario-listado {
  position: relative;
}
.formulario-listado :deep(.formulario-ubicacion) {
  padding-bottom: 0;
}
.boton-agregar-coincidencias:focus-visible {
  outline: 2px solid var(--color-acento);
  outline-offset: 2px;
}
.resultado-coincidencias-listado {
  width: 100%;
  margin-top: 0.65rem;
  color: var(--color-texto-principal);
}
.resultado-coincidencias-listado p {
  margin: 0 0 0.65rem;
}
.resumen-coincidencias-listado {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-bottom: 0.65rem;
  padding: 0.75rem;
  border: 1px solid var(--color-borde);
  border-radius: 9px;
  background: var(--color-superficie);
}
.total-coincidencias-listado {
  color: var(--color-texto-principal);
}
.detalle-coincidencias-listado {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
  color: var(--color-texto-secundario);
  font-size: 0.85rem;
}
.detalle-coincidencias-listado strong {
  color: var(--color-primario-claro);
}
.boton-agregar-coincidencias {
  width: 100%;
  min-height: 44px;
  padding: 0.6rem;
  border: 1px solid var(--color-borde);
  border-radius: 9px;
  background: var(--color-primario);
  color: var(--color-texto-principal);
  font-weight: 700;
  cursor: pointer;
}
.boton-agregar-coincidencias:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.fila-codigo-camara {
  display: block;
}
.contenedor-input-codigo {
  width: 100%;
}
.campo-entrada-formulario.campo-agregado-listado {
  border-color: var(--color-exito);
  animation: pulso-campo-agregado 0.8s ease-out;
}
@keyframes pulso-campo-agregado {
  0%, 100% {
    box-shadow: 0 0 0 0 transparent;
  }
  35% {
    box-shadow: 0 0 0 5px color-mix(in oklab, var(--color-exito) 35%, transparent);
  }
}
.aviso-articulo-agregado {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  margin-top: 0.75rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid var(--color-exito);
  border-radius: 10px;
  background: color-mix(in oklab, var(--color-exito) 10%, var(--color-superficie));
  color: var(--color-exito);
}
.datos-articulo-agregado {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}
.datos-articulo-agregado span {
  color: var(--color-texto-principal);
  overflow-wrap: anywhere;
}
.datos-articulo-agregado small {
  color: var(--color-texto-secundario);
}
@media (prefers-reduced-motion: reduce) {
  .campo-entrada-formulario.campo-agregado-listado {
    animation: none;
  }
}
.acciones-entrada-listado {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.65rem;
  margin-top: 0.65rem;
}
.boton-accion-entrada-listado {
  min-width: 0;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.6rem 0.7rem;
  border: 1px solid var(--color-borde);
  border-radius: 9px;
  color: var(--color-texto-principal);
  background: var(--color-primario);
  font-weight: 700;
  cursor: pointer;
}
.boton-accion-entrada-listado:focus-visible {
  outline: 2px solid var(--color-acento);
  outline-offset: 2px;
}
.boton-accion-entrada-listado:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.boton-escanear-listado {
  background: var(--color-primario-oscuro);
}
.input-excel-listado-oculto {
  display: none;
}
.icono-girando {
  animation: girar-icono-listado 1s linear infinite;
}
@keyframes girar-icono-listado {
  to {
    transform: rotate(360deg);
  }
}
.aviso-articulo-repetido {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 0.75rem;
  padding: 0.9rem;
  color: var(--color-texto-principal);
  background: color-mix(in oklab, var(--color-acento) 10%, var(--color-superficie));
  border: 1px solid var(--color-acento);
  border-radius: 10px;
}
.datos-articulo-repetido {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.85rem;
}
.datos-articulo-repetido strong {
  overflow-wrap: anywhere;
}
.datos-articulo-repetido span {
  color: var(--color-texto-secundario);
  font-size: 0.76rem;
}
.aviso-articulo-repetido p {
  margin: 0;
  font-size: 0.88rem;
}
.acciones-articulo-repetido {
  display: flex;
  gap: 0.6rem;
}
.acciones-articulo-repetido button {
  min-height: 40px;
  padding: 0.55rem 0.9rem;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 700;
}
.boton-confirmar-repetido {
  background: var(--color-primario);
}
.boton-cancelar-repetido {
  background: var(--color-superficie);
}
@media (max-width: 480px) {
  .acciones-articulo-repetido button {
    flex: 1;
  }
}
</style>
