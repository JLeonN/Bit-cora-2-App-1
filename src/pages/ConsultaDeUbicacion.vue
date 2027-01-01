<template>
  <div class="contenedor-consulta">
    <div class="encabezado-con-base-datos">
      <h2 class="titulo-consulta">Consulta de ubicación</h2>
      <BotonBaseDatosFaltante />
    </div>

    <div class="selector-modo-consulta" role="group" aria-label="Tipo de consulta">
      <button type="button" :aria-pressed="modoConsulta === 'articulo'" @click="cambiarModoConsulta('articulo')">Buscar artículo</button>
      <button type="button" :aria-pressed="modoConsulta === 'ubicacion'" @click="cambiarModoConsulta('ubicacion')">Buscar ubicación</button>
    </div>
    <section v-if="modoConsulta === 'ubicacion'" class="consulta-estante">
      <form class="formulario-estante" @submit.prevent="consultarEstante">
        <label for="ubicacion-consultada">Ubicación</label>
        <input id="ubicacion-consultada" v-model="ubicacionBuscada" placeholder="Ejemplo: 3B7" @focus="$event.target.select()" @input="sugerenciasPisos = []" />
        <button type="submit">Buscar</button>
      </form>
      <p v-if="mensajeConsultaEstante" role="status">{{ mensajeConsultaEstante }}</p>
      <div v-if="ubicacionConsultada">
        <h3>{{ ubicacionConsultada }} · {{ resultadosEstante.length }} {{ resultadosEstante.length === 1 ? 'artículo' : 'artículos' }}</h3>
        <small v-if="variantesUbicacion.length" class="aclaracion-ubicacion">También registrado como: {{ variantesUbicacion.join(', ') }}</small>
        <p v-if="!resultadosEstante.length">No se encontraron artículos registrados en esta ubicación.</p>
        <div v-if="sugerenciasPisos.length" class="sugerencias-pisos">
          <p>¿Quiziste buscar en otro piso?</p>
          <div class="opciones-pisos">
            <button v-for="sugerencia in sugerenciasPisos" :key="sugerencia.ubicacion" type="button" @click="elegirSugerenciaPiso(sugerencia.ubicacion)">
              {{ sugerencia.ubicacion }} · {{ sugerencia.cantidad }} {{ sugerencia.cantidad === 1 ? 'artículo' : 'artículos' }}
            </button>
          </div>
        </div>
        <ul class="resultados-estante">
          <li v-for="articulo in resultadosEstante" :key="articulo.codigo">
            <strong>{{ articulo.nombre }}</strong>
            <div class="datos-articulo-estante">
              <span>Código: {{ articulo.codigo }}</span>
              <span>Stock Excel: {{ articulo.stock === '' || articulo.stock == null ? 'No disponible' : articulo.stock }}</span>
            </div>
            <small v-if="articulo.ubicacion !== ubicacionConsultada" class="aclaracion-ubicacion">Ubicación registrada: {{ articulo.ubicacion }}</small>
          </li>
        </ul>
        <div v-if="resultadosEstante.length" class="acciones-envio-consulta">
          <div class="botones-envio-estante">
            <button type="button" class="boton-accion-general" :disabled="enviandoStockEstante" @click="enviarEstanteAStock">
              <IconPackages class="icono-stock-estante" :size="20" :stroke="2" />
              <span>{{ enviandoStockEstante ? 'Enviando…' : 'Enviar todos a Stock' }}</span>
            </button>
            <button type="button" class="boton-accion-general boton-enviar-etiquetas" :disabled="enviandoEtiquetasEstante" @click="enviarEstanteAEtiquetas">
              <IconTag :size="20" />
              <span>{{ enviandoEtiquetasEstante ? 'Enviando…' : 'Enviar todos a Etiquetas' }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <div v-show="modoConsulta === 'articulo'" ref="bloqueBuscadorRef" class="bloque-buscador" :class="{ 'bloque-buscador-con-resultado': articuloConsultado }">
      <CampoContextoArticulo
        id-campo="contexto-consulta-ubicacion"
        :model-value="contextoBusqueda"
        @update:model-value="actualizarContextoBusqueda"
      />
      <div class="campo-buscador">
        <input
          ref="inputBusquedaRef"
          v-model="busquedaArticulo"
          type="text"
          placeholder="Código o nombre del artículo"
          class="input-buscador"
          @focus="manejarEnfoqueBusqueda"
          @blur="manejarDesenfoqueBusqueda"
          @keydown="manejarDobleEspacio"
          @input="manejarInputBusqueda"
          @keyup.enter="buscarArticuloExacto"
        />
        <button
          v-if="busquedaArticulo"
          type="button"
          class="boton-copiar-busqueda"
          title="Copiar texto"
          @click="copiarBusquedaActual"
        >
          <IconCopy :size="16" />
        </button>

        <BuscadorArticulos
          v-if="mostrarBuscador && busquedaArticulo.length >= 3"
          :busqueda="busquedaArticulo"
          :contexto-busqueda="contextoBusqueda"
          elegir-codigo-con-prefijo
          :codigo-confirmado="codigoConfirmado"
          @articulo-seleccionado="seleccionarArticulo"
          @estado-busqueda="manejarEstadoBuscador"
        />
      </div>

      <button type="button" class="boton-camara" @click="abrirCamara">
        <IconCamera :stroke="2" />
      </button>
    </div>

    <TransitionGroup v-if="modoConsulta === 'articulo' && historialConsultas.length" name="navegacion-historial" tag="div" class="navegacion-consultas" aria-label="Historial de consultas">
      <button v-if="indiceConsulta > 0" key="anterior" type="button" @click="navegarConsulta(-1)"><IconChevronLeft :size="20" aria-hidden="true" /> Anterior</button>
      <button v-if="indiceConsulta < historialConsultas.length - 1" key="siguiente" type="button" @click="navegarConsulta(1)">Siguiente <IconChevronRight :size="20" aria-hidden="true" /></button>
    </TransitionGroup>

    <div class="contenedor-resultados-consulta">
      <transition name="mostrar-resultado">
        <div v-if="articuloConsultado && modoConsulta === 'articulo'" :key="articuloConsultado.codigo" class="resultado-consulta">
          <div class="tarjeta-resultado" :class="{ 'tarjeta-sl-neon': esUbicacionOriginalSL }">
            <div class="encabezado-resultado">
              <p class="etiqueta-resultado">Historial de ubicaciones</p>
              <button
                type="button"
                class="boton-compartir-whatsapp"
                title="Compartir artículo por WhatsApp"
                aria-label="Compartir artículo por WhatsApp"
                @click="compartirArticuloWhatsApp"
              >
                <IconBrandWhatsapp :size="23" :stroke="2" aria-hidden="true" />
              </button>
            </div>
            <p v-if="ubicacionActualVisual" class="ubicacion-original">Ubicación vigente: <strong>{{ ubicacionActualVisual }}</strong></p>
            <div class="lista-historial-ubicaciones">
              <p
                v-for="(ubicacion, indice) in historialVisual"
                :key="`historial-${indice}`"
                class="valor-ubicacion"
                :class="{ 'texto-sl-neon': ubicacion === 'SL' && esUbicacionOriginalSL }"
              >
                {{ ubicacion }}
              </p>
            </div>
            <p class="ubicacion-original">
              <IconFileSpreadsheet :size="16" class="icono-origen-excel" aria-hidden="true" />
              Original Excel:
              <strong :class="{ 'texto-sl-neon': esUbicacionOriginalSL }">{{
                articuloConsultado.ubicacionAntigua || 'SIN UBICACIÓN'
              }}</strong>
            </p>
            <p class="valor-nombre">{{ articuloConsultado.nombre }}</p>
            <p class="valor-codigo">{{ articuloConsultado.codigo }}</p>
            <p class="valor-stock-excel">Stock del Excel: {{ articuloConsultado.stock || 'Sin stock' }}</p>
            <CodigoBarraConsulta v-if="!articuloConsultado.inexistente" :codigo="String(articuloConsultado.codigo || '')" />
          </div>

          <button v-if="!articuloConsultado.inexistente" type="button" class="boton-actualizar-ubicacion" @click="alternarEditorUbicacion">
            {{ mostrarEditorUbicacion ? 'Cancelar actualización' : 'Actualizar ubicación' }}
          </button>

          <transition name="mostrar-editor" @after-enter="mostrarContenidoDesplegado">
            <form
              v-if="mostrarEditorUbicacion"
              class="editor-ubicacion"
              @submit.prevent="guardarNuevaUbicacion"
            >
              <div class="campo-editor">
                <input
                  ref="inputNuevaUbicacionRef"
                  v-model="nuevaUbicacion"
                  type="text"
                  enterkeyhint="done"
                  placeholder="Nueva ubicación"
                  class="input-ubicacion"
                  @blur="formatearNuevaUbicacion"
                />
                <button
                  v-if="nuevaUbicacion"
                  type="button"
                  class="boton-limpiar-ubicacion"
                  title="Limpiar ubicación"
                  @click="nuevaUbicacion = ''"
                >
                  <IconTrash :size="16" />
                </button>
              </div>
              <button type="submit" class="boton-guardar-ubicacion">Guardar ubicación</button>
            </form>
          </transition>

          <div class="acciones-envio-consulta">
            <button type="button" class="boton-accion-consulta" :disabled="enviandoStock" @click="enviarAStock">
              {{ enviandoStock ? 'Enviando…' : 'Enviar a Stock' }}
            </button>
            <div class="accion-desplegable-consulta">
              <button
                type="button"
                class="boton-accion-consulta"
                :aria-expanded="mostrarEnvioListado"
                aria-controls="panel-envio-listado"
                @click="alternarEnvioListado"
              >
                {{ mostrarEnvioListado ? 'Cerrar envío a Listado' : 'Enviar a Listado' }}
              </button>
              <transition name="mostrar-editor" @after-enter="mostrarContenidoDesplegado">
                <div v-if="mostrarEnvioListado" id="panel-envio-listado" class="panel-envio-consulta">
                  <GestorListados
                    :listados="listadosDisponibles"
                    :listado-activo="listadoSeleccionado"
                    :ocupado="enviandoListado"
                    solo-seleccion
                    @abrir="seleccionarListadoEnvio"
                  />
                  <button type="button" class="boton-confirmar-envio" :disabled="!idListadoSeleccionado || enviandoListado" @click="enviarAListado">
                    {{ enviandoListado ? 'Enviando…' : 'Enviar al listado elegido' }}
                  </button>
                </div>
              </transition>
            </div>
            <div class="accion-desplegable-consulta">
              <button
                type="button"
                class="boton-accion-consulta"
                :aria-expanded="mostrarEnvioEtiquetas"
                aria-controls="panel-envio-etiquetas"
                @click="alternarEnvioEtiquetas"
              >
                {{ mostrarEnvioEtiquetas ? 'Cerrar envío a Etiquetas' : 'Enviar a Etiquetas' }}
              </button>
              <transition name="mostrar-editor" @after-enter="mostrarContenidoDesplegado">
                <form v-if="mostrarEnvioEtiquetas" id="panel-envio-etiquetas" class="panel-envio-consulta" @submit.prevent="enviarAEtiquetas">
                  <label for="copias-consulta">Cantidad de copias</label>
                  <div class="controles-copias-consulta">
                    <button
                      type="button"
                      class="boton-cantidad-consulta"
                      aria-label="Quitar una copia"
                      :disabled="enviandoEtiquetas || cantidadCopias <= 1"
                      @click="ajustarCantidadCopias(-1)"
                    >
                      <IconMinus :size="18" :stroke="2" aria-hidden="true" />
                    </button>
                    <input
                      id="copias-consulta"
                      v-model.number="cantidadCopias"
                      type="number"
                      min="1"
                      step="1"
                      inputmode="numeric"
                      class="input-copias-consulta"
                      :disabled="enviandoEtiquetas"
                      required
                      @blur="normalizarCantidadCopias"
                    />
                    <button
                      type="button"
                      class="boton-cantidad-consulta"
                      aria-label="Agregar una copia"
                      :disabled="enviandoEtiquetas || cantidadCopias >= Number.MAX_SAFE_INTEGER"
                      @click="ajustarCantidadCopias(1)"
                    >
                      <IconPlus :size="18" :stroke="2" aria-hidden="true" />
                    </button>
                  </div>
                  <button type="submit" class="boton-confirmar-envio" :disabled="enviandoEtiquetas">
                    {{ enviandoEtiquetas ? 'Enviando…' : 'Enviar a Etiquetas' }}
                  </button>
                </form>
              </transition>
            </div>
          </div>
        </div>
      </transition>
    </div>

    <ModalArticuloConPrefijo
      :model-value="opcionesDuplicadas.length > 0"
      :opciones="opcionesDuplicadas"
      @articulo-seleccionado="seleccionarDuplicadoHistorial"
      @cancelar="cancelarDuplicadoHistorial"
    />

    <CamaraEscaneo
      ref="camaraEscaneoRef"
      v-if="mostrarCamara"
      :escaneo-unico="true"
      elegir-codigo-con-prefijo
      @cancelar="cerrarCamara"
      @finalizar="procesarCodigosEscaneados"
      @modal-abierto="manejarModalAbierto"
      @modal-cerrado="manejarModalCerrado"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Notify } from 'quasar'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import { IconCamera, IconTrash, IconCopy, IconBrandWhatsapp, IconMinus, IconPlus, IconFileSpreadsheet, IconPackages, IconTag, IconChevronLeft, IconChevronRight } from '@tabler/icons-vue'
import BotonBaseDatosFaltante from '../components/Logica/Compartidos/BotonBaseDatosFaltante.vue'
import BuscadorArticulos from '../components/Logica/Compartidos/BuscadorArticulos.vue'
import ModalArticuloConPrefijo from '../components/Logica/Compartidos/ModalArticuloConPrefijo.vue'
import { resolverBusquedaArticuloConPrefijo } from '../components/Logica/Compartidos/ServicioBusquedaArticulos.js'
import CampoContextoArticulo from '../components/Logica/Compartidos/CampoContextoArticulo.vue'
import CamaraEscaneo from '../components/Logica/Ubicaciones/CamaraEscaneo.vue'
import GestorListados from '../components/Logica/Listados/GestorListados.vue'
import CodigoBarraConsulta from '../components/Logica/Ubicaciones/CodigoBarraConsulta.vue'
import {
  obtenerInformacionArchivo,
  obtenerArticulosCargados,
  obtenerArticulosBaseOriginal,
  obtenerEstadoCarga,
  obtenerHistorialUbicaciones,
} from '../components/BaseDeDatos/LectorExcel.js'
import { registrarUbicacionArticulo } from '../components/Logica/Ubicaciones/ServicioRegistroUbicacion.js'
import { obtenerUltimaUbicacionRegistrada } from '../components/Logica/Ubicaciones/ServicioRegistroUbicacion.js'
import { obtenerUbicaciones } from '../components/BaseDeDatos/usoAlmacenamientoUbicaciones.js'
import { obtenerCambiosUbicacion } from '../components/BaseDeDatos/UsoHistorialUbicaciones.js'
import { buscarArticulosPorUbicacion } from '../components/Logica/Ubicaciones/ServicioUbicacionVigente.js'
import { guardarRegistroStock, guardarRegistrosStock, normalizarCantidadStock, obtenerSesionStock } from '../components/BaseDeDatos/UsoAlmacenamientoStock.js'
import { guardarListado, obtenerListado, obtenerListados } from '../components/BaseDeDatos/UsoAlmacenamientoListados.js'
import { cargarDatosLocalesArticulos, resolverDatosArticulo } from '../components/Logica/Compartidos/ServicioDatosLocalesArticulo.js'
import { agregarEtiquetasDesdeArticulos } from '../components/Logica/Etiquetas/ServicioEnvioEtiquetas.js'
import { normalizarInputPreservandoCursor } from '../components/Logica/Compartidos/NormalizarInputCursor.js'
import { obtenerArticuloExacto } from '../components/Logica/Compartidos/ServicioBusquedaArticulos.js'
import { desplazarAlFinalDePagina } from '../components/Botones/ConfiguracionBarraInferior.js'
import {
  abrirWhatsAppConMensaje,
  abrirWhatsAppEnAndroid,
} from '../components/Logica/Compartidos/CompartirWhatsApp.js'
import {
  AMBITOS_CONTEXTO_ARTICULO,
  obtenerContextoArticulo,
  guardarContextoArticulo,
} from '../components/BaseDeDatos/UsoAlmacenamientoContextosArticulo.js'

const emit = defineEmits(['configurar-barra'])
const CLAVE_ULTIMO_LISTADO_CONSULTA = 'ultimo_listado_consulta_ubicacion'
const CLAVE_HISTORIAL_CONSULTAS = 'historial_consultas_ubicacion'
const MAXIMO_HISTORIAL_CONSULTAS = 50
const historialConsultas = ref([])
const indiceConsulta = ref(-1)
const opcionesDuplicadas = ref([])
const indiceDuplicadoPendiente = ref(null)
let colaHistorialConsultas = Promise.resolve()

const cargaHistorialConsultas = Preferences.get({ key: CLAVE_HISTORIAL_CONSULTAS })
  .then(({ value }) => {
    if (!value) return
    const guardados = JSON.parse(value)
    if (!Array.isArray(guardados)) return
    historialConsultas.value = [...new Set(guardados.filter((codigo) => typeof codigo === 'string').map((codigo) => codigo.trim().toUpperCase()).filter(Boolean))].slice(-MAXIMO_HISTORIAL_CONSULTAS)
    indiceConsulta.value = historialConsultas.value.length
  })
  .catch((error) => console.error('No se pudo cargar el historial de consultas:', error))

function registrarConsulta(codigo) {
  const codigoNormalizado = String(codigo || '').trim().toUpperCase()
  if (!codigoNormalizado) return
  colaHistorialConsultas = colaHistorialConsultas.then(async () => {
    await cargaHistorialConsultas
    historialConsultas.value = [...historialConsultas.value.filter((item) => item !== codigoNormalizado), codigoNormalizado].slice(-MAXIMO_HISTORIAL_CONSULTAS)
    indiceConsulta.value = historialConsultas.value.length - 1
    try {
      await Preferences.set({ key: CLAVE_HISTORIAL_CONSULTAS, value: JSON.stringify(historialConsultas.value) })
    } catch (error) {
      console.error('No se pudo guardar el historial de consultas:', error)
      Notify.create({ type: 'negative', message: 'No se pudo guardar el historial de consultas', position: 'top' })
    }
  })
}

const modoConsulta = ref('articulo')
const ubicacionBuscada = ref('')
const ubicacionConsultada = ref('')
const resultadosEstante = ref([])
const sugerenciasPisos = ref([])
const enviandoStockEstante = ref(false)
const enviandoEtiquetasEstante = ref(false)
const variantesUbicacion = computed(() => [...new Set(
  resultadosEstante.value.map((articulo) => articulo.ubicacion).filter((ubicacion) => ubicacion && ubicacion !== ubicacionConsultada.value && ubicacion.replace(/-/g, '') === ubicacionConsultada.value.replace(/-/g, '')),
)])
const mensajeConsultaEstante = ref('')

function cambiarModoConsulta(modo) {
  if (modo === modoConsulta.value) return
  modoConsulta.value = modo
  ubicacionBuscada.value = ''
  articuloConsultado.value = null
  cancelarDuplicadoHistorial()
  indiceConsulta.value = historialConsultas.value.length
  mostrarEditorUbicacion.value = false
  mostrarBuscador.value = false
  ubicacionConsultada.value = ''
  resultadosEstante.value = []
  sugerenciasPisos.value = []
  mensajeConsultaEstante.value = ''
}

async function consultarEstante() {
  const ubicacion = ubicacionBuscada.value.trim().toUpperCase()
  ubicacionConsultada.value = ''
  resultadosEstante.value = []
  sugerenciasPisos.value = []
  mensajeConsultaEstante.value = ''
  if (!ubicacion) {
    mensajeConsultaEstante.value = 'Ingresá una ubicación para buscar.'
    return
  }
  if (!obtenerEstadoCarga().cargado) {
    mensajeConsultaEstante.value = 'Cargá el Excel para consultar ubicaciones.'
    return
  }
  try {
    const [cambios, ubicacionesLegadas] = await Promise.all([obtenerCambiosUbicacion(), obtenerUbicaciones()])
    const informacion = obtenerInformacionArchivo()
    const datosBusqueda = {
      articulos: informacion?.fechaCargaExcel ? obtenerArticulosBaseOriginal() : obtenerArticulosCargados(),
      cambios: cambios.slice(informacion?.indiceCambiosExcel ?? 0),
      fechaCargaExcel: informacion?.fechaCargaExcel,
      usarOrdenRegistro: Number.isInteger(informacion?.indiceCambiosExcel),
      ubicacionesLegadas,
    }
    resultadosEstante.value = buscarArticulosPorUbicacion({ ...datosBusqueda, ubicacion })
    if (!resultadosEstante.value.length && /^\d+-*[A-Z]\d+$/.test(ubicacion)) {
      sugerenciasPisos.value = [1, 2, 3].map((piso) => {
        const ubicacionSugerida = `P${piso}-${ubicacion}`
        const cantidad = buscarArticulosPorUbicacion({ ...datosBusqueda, ubicacion: ubicacionSugerida }).length
        return { ubicacion: ubicacionSugerida, cantidad }
      }).filter((sugerencia) => sugerencia.cantidad > 0)
    }
    ubicacionConsultada.value = ubicacion
  } catch (error) {
    console.error('Error al consultar la ubicación:', error)
    mensajeConsultaEstante.value = 'No se pudo consultar la ubicación. Intentá nuevamente.'
  }
}

function elegirSugerenciaPiso(ubicacion) {
  ubicacionBuscada.value = ubicacion
  consultarEstante()
}

async function enviarEstanteAStock() {
  if (!resultadosEstante.value.length || enviandoStockEstante.value) return
  const resultados = [...resultadosEstante.value]
  enviandoStockEstante.value = true
  try {
    const fuenteExcel = obtenerInformacionArchivo()
    if (!fuenteExcel) throw new Error('Cargá el Excel maestro antes de enviar a Stock')
    const sesion = await obtenerSesionStock()
    const existentes = new Set(sesion.registros.map((registro) => registro.codigo))
    const articulos = resultados.filter((articulo) => !existentes.has(articulo.codigo))
    const registros = articulos.map((articulo) => {
      const stock = normalizarCantidadStock(articulo.stock, { permitirDecimal: true })
      return {
        codigo: articulo.codigo,
        nombre: articulo.nombre,
        stockExcel: stock.valor ?? 0,
        stockContado: stock.valor ?? 0,
        stockExcelAjustado: stock.ajustado,
        ubicacionActual: articulo.ubicacion,
        ubicacionOriginalExcel: articulo.ubicacionAntigua,
        ubicacionOrigen: articulo.origen === 'excel' ? 'excel' : 'usuario',
        confirmado: false,
      }
    })
    if (registros.length) await guardarRegistrosStock(registros, fuenteExcel)
    const omitidos = resultados.length - registros.length
    Notify.create({ type: registros.length ? 'positive' : 'info', message: `${registros.length} enviados a Stock${omitidos ? `, ${omitidos} ya estaban registrados` : ''}`, position: 'top' })
  } catch (error) {
    Notify.create({ type: 'negative', message: error.message || 'No se pudieron enviar los artículos a Stock', position: 'top' })
  } finally {
    enviandoStockEstante.value = false
  }
}

async function enviarEstanteAEtiquetas() {
  if (!resultadosEstante.value.length || enviandoEtiquetasEstante.value) return
  enviandoEtiquetasEstante.value = true
  try {
    const resultado = await agregarEtiquetasDesdeArticulos(resultadosEstante.value, 1)
    Notify.create({ type: 'positive', message: `${resultado.cantidad} artículos enviados a Etiquetas`, position: 'top' })
  } catch (error) {
    Notify.create({ type: 'negative', message: error.message || 'No se pudieron enviar los artículos a Etiquetas', position: 'top' })
  } finally {
    enviandoEtiquetasEstante.value = false
  }
}

const busquedaArticulo = ref('')
const codigoConfirmado = ref('')
const contextoBusqueda = ref('')
const articuloConsultado = ref(null)
const ubicacionActualVisual = ref('')
watch(articuloConsultado, async (articulo, anterior, onCleanup) => {
  let vigente = true
  onCleanup(() => { vigente = false })
  ubicacionActualVisual.value = ''
  if (!articulo?.codigo) return
  const ubicaciones = await obtenerUbicaciones()
  if (vigente) ubicacionActualVisual.value = obtenerUltimaUbicacionRegistrada(articulo.codigo, ubicaciones, articulo, articulo.ubicacionAntigua)
})
const mostrarBuscador = ref(false)
const inputEnfocado = ref(false)
const mostrarCamara = ref(false)
const mostrarEditorUbicacion = ref(false)
const nuevaUbicacion = ref('')
const modalActivo = ref(false)
const baseDatosCargada = ref(false)
const inputBusquedaRef = ref(null)
const camaraEscaneoRef = ref(null)
const inputNuevaUbicacionRef = ref(null)
const bloqueBuscadorRef = ref(null)
const ultimoEspacioTiempo = ref(0)
const seleccionRecienteDesdeBuscador = ref(false)
const textoCopiadoBusqueda = ref('')
const mostrarEnvioListado = ref(false)
const mostrarEnvioEtiquetas = ref(false)
const listadosDisponibles = ref([])
const idListadoSeleccionado = ref('')
const cantidadCopias = ref(1)
const enviandoStock = ref(false)
const enviandoListado = ref(false)
const enviandoEtiquetas = ref(false)

const listadoSeleccionado = computed(() => listadosDisponibles.value.find((listado) => listado.id === idListadoSeleccionado.value) || null)

let intervaloBaseDatos = null

const historialVisual = computed(() => {
  if (!articuloConsultado.value?.codigo) return []
  const historial = Array.isArray(articuloConsultado.value.historialUbicaciones)
    ? [...articuloConsultado.value.historialUbicaciones]
    : []
  if (historial.length === 0) {
    return [articuloConsultado.value.ubicacionAntigua || 'SIN UBICACIÓN']
  }
  return [...historial].reverse()
})

const esUbicacionOriginalSL = computed(
  () => (articuloConsultado.value?.ubicacionAntigua || '').trim().toUpperCase() === 'SL',
)

const mostrarContenidoDesplegado = (elemento) => {
  const ventanaVisual = window.visualViewport
  const limiteSuperior = (ventanaVisual?.offsetTop || 0)
    + (document.querySelector('.q-header')?.getBoundingClientRect().height || 0) + 8
  let limiteInferior = (ventanaVisual?.offsetTop || 0) + (ventanaVisual?.height || window.innerHeight) - 8
  const barraInferior = document.querySelector('.barra-botones-inferior')?.getBoundingClientRect()
  if (barraInferior && barraInferior.top < limiteInferior && barraInferior.bottom > limiteSuperior) {
    limiteInferior = barraInferior.top - 8
  }
  const panel = elemento.getBoundingClientRect()
  const desplazamiento = panel.height > limiteInferior - limiteSuperior
    ? panel.top - limiteSuperior
    : Math.max(0, panel.bottom - limiteInferior)
  if (desplazamiento > 0) window.scrollBy({ top: desplazamiento, behavior: 'smooth' })
}

const cerrarPanelesEnvio = () => {
  mostrarEnvioListado.value = false
  mostrarEnvioEtiquetas.value = false
  idListadoSeleccionado.value = ''
  cantidadCopias.value = 1
}

const alternarEnvioListado = async () => {
  mostrarEnvioListado.value = !mostrarEnvioListado.value
  mostrarEnvioEtiquetas.value = false
  if (!mostrarEnvioListado.value) return
  idListadoSeleccionado.value = ''
  listadosDisponibles.value = []
  try {
    const [listados, preferencia] = await Promise.all([
      obtenerListados(),
      Preferences.get({ key: CLAVE_ULTIMO_LISTADO_CONSULTA }),
    ])
    if (!mostrarEnvioListado.value) return
    listadosDisponibles.value = listados.sort(
      (primero, segundo) => primero.creadoEn - segundo.creadoEn,
    )
    idListadoSeleccionado.value = listadosDisponibles.value.some((listado) => listado.id === preferencia.value)
      ? preferencia.value
      : ''
    if (listadosDisponibles.value.length === 0) {
      Notify.create({ type: 'warning', message: 'Primero creá un listado', position: 'top' })
    }
  } catch (error) {
    Notify.create({ type: 'negative', message: error.message || 'No se pudieron cargar los listados', position: 'top' })
  }
}

const seleccionarListadoEnvio = async (id) => {
  idListadoSeleccionado.value = id
  try {
    await Preferences.set({ key: CLAVE_ULTIMO_LISTADO_CONSULTA, value: id })
  } catch {
    Notify.create({ type: 'warning', message: 'No se pudo recordar el listado elegido', position: 'top' })
  }
}

const alternarEnvioEtiquetas = () => {
  mostrarEnvioEtiquetas.value = !mostrarEnvioEtiquetas.value
  mostrarEnvioListado.value = false
  cantidadCopias.value = 1
}

const normalizarCantidadCopias = () => {
  const cantidad = Number(cantidadCopias.value)
  cantidadCopias.value = Number.isFinite(cantidad) && cantidad >= 1
    ? Math.min(Math.trunc(cantidad), Number.MAX_SAFE_INTEGER)
    : 1
}

const ajustarCantidadCopias = (cambio) => {
  const cantidad = Number.isSafeInteger(cantidadCopias.value) && cantidadCopias.value >= 1
    ? cantidadCopias.value
    : cambio > 0 ? 0 : 1
  cantidadCopias.value = Math.max(1, Math.min(cantidad + cambio, Number.MAX_SAFE_INTEGER))
}

const obtenerUbicacionActualConsulta = async (articulo) => {
  const ubicaciones = await obtenerUbicaciones()
  return obtenerUltimaUbicacionRegistrada(articulo.codigo, ubicaciones, articulo, articulo.ubicacionAntigua)
    || articulo.ubicacionAntigua || ''
}

const enviarAStock = async () => {
  const articulo = articuloConsultado.value
  if (!articulo?.codigo || enviandoStock.value) return
  enviandoStock.value = true
  try {
    const fuenteExcel = obtenerInformacionArchivo()
    if (!fuenteExcel) throw new Error('Cargá el Excel maestro antes de enviar a Stock')
    const sesion = await obtenerSesionStock()
    if (sesion.registros.some((registro) => registro.codigo === articulo.codigo)) {
      Notify.create({ type: 'info', message: 'Este artículo ya está en Stock', position: 'top' })
      return
    }
    const stockExcel = normalizarCantidadStock(articulo.stock, { permitirDecimal: true })
    const ubicacionActual = await obtenerUbicacionActualConsulta(articulo)
    await guardarRegistroStock({
      codigo: articulo.codigo,
      nombre: articulo.nombre,
      stockExcel: stockExcel.valor ?? 0,
      stockContado: stockExcel.valor ?? 0,
      stockExcelAjustado: stockExcel.ajustado,
      ubicacionActual,
      ubicacionOriginalExcel: articulo.ubicacionAntigua,
      ubicacionOrigen: ubicacionActual === articulo.ubicacionAntigua ? 'excel' : 'usuario',
      confirmado: false,
    }, fuenteExcel)
    Notify.create({ type: 'positive', message: 'Artículo enviado a Stock como pendiente de conteo', position: 'top' })
  } catch (error) {
    Notify.create({ type: 'negative', message: error.message || 'No se pudo enviar a Stock', position: 'top' })
  } finally {
    enviandoStock.value = false
  }
}

const enviarAListado = async () => {
  const articulo = articuloConsultado.value
  if (!articulo?.codigo || !idListadoSeleccionado.value || enviandoListado.value) return
  enviandoListado.value = true
  try {
    const listado = await obtenerListado(idListadoSeleccionado.value)
    if (!listado) throw new Error('El listado elegido ya no existe')
    if (listado.articulos.some((fila) => fila.codigo === articulo.codigo)) {
      Notify.create({ type: 'info', message: 'Este artículo ya está en el listado elegido', position: 'top' })
      return
    }
    const datosLocales = await cargarDatosLocalesArticulos()
    const { stockListado, ubicacionListado } = resolverDatosArticulo(articulo, datosLocales)
    listado.articulos.push({
      idFila: crypto.randomUUID(),
      codigo: articulo.codigo,
      descripcion: articulo.nombre,
      stockOriginal: articulo.stock ?? '',
      stockListado,
      ubicacionOriginal: articulo.ubicacionAntigua || '',
      ubicacionListado,
      fechaIngreso: Date.now(),
    })
    await guardarListado(listado)
    mostrarEnvioListado.value = false
    Notify.create({ type: 'positive', message: `Artículo enviado a ${listado.nombre}`, position: 'top' })
  } catch (error) {
    Notify.create({ type: 'negative', message: error.message || 'No se pudo enviar al listado', position: 'top' })
  } finally {
    enviandoListado.value = false
  }
}

const enviarAEtiquetas = async () => {
  const articulo = articuloConsultado.value
  if (!articulo?.codigo || enviandoEtiquetas.value) return
  if (!Number.isSafeInteger(cantidadCopias.value) || cantidadCopias.value < 1) {
    Notify.create({ type: 'warning', message: 'Ingresá una cantidad válida de copias', position: 'top' })
    return
  }
  enviandoEtiquetas.value = true
  try {
    const ubicacion = await obtenerUbicacionActualConsulta(articulo)
    await agregarEtiquetasDesdeArticulos([{ ...articulo, ubicacion }], cantidadCopias.value)
    mostrarEnvioEtiquetas.value = false
    Notify.create({ type: 'positive', message: 'Etiqueta agregada', position: 'top' })
  } catch (error) {
    Notify.create({ type: 'negative', message: error.message || 'No se pudo enviar a Etiquetas', position: 'top' })
  } finally {
    enviandoEtiquetas.value = false
  }
}

const compartirArticuloWhatsApp = async () => {
  const articulo = articuloConsultado.value
  if (!articulo?.nombre || !articulo?.codigo) return

  const mensaje = `*Artículo:* ${articulo.nombre}\n*Código:* ${articulo.codigo}`
  try {
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      await abrirWhatsAppEnAndroid(mensaje)
    } else {
      abrirWhatsAppConMensaje(mensaje)
    }
  } catch (error) {
    console.error('[ConsultaDeUbicacion] No se pudo abrir WhatsApp:', error)
    Notify.create({
      type: 'negative',
      message: 'No se pudo abrir WhatsApp. Intentá nuevamente.',
      position: 'top',
    })
  }
}

const configuracionBarra = computed(() => ({
  mostrarAgregar: false,
  mostrarIrAlFinal: modoConsulta.value === 'ubicacion' && resultadosEstante.value.length >= 7,
  tituloIrAlFinal: 'Ir al final de los resultados',
  mostrarEnviar: false,
  puedeEnviar: false,
  botonesPersonalizados: [],
  modalActivo: modalActivo.value,
}))

const metodosParaBarra = {
  onAgregar: () => {},
  onIrAlFinal: () => desplazarAlFinalDePagina(),
  onEnviar: () => {},
  onAccionPersonalizada: () => {},
  onAtrasNativo: () => cerrarPasoAtrasNativo(),
}

const actualizarConfiguracionBarra = () => {
  emit('configurar-barra', configuracionBarra.value, metodosParaBarra)
}

const actualizarEstadoBaseDatos = () => {
  const estado = obtenerEstadoCarga()
  baseDatosCargada.value = estado.cargado
}

const normalizarTextoBusqueda = (valor) => {
  if (!valor) return ''
  let texto = valor.toUpperCase()
  texto = texto.replace(/[^A-Z0-9\u00D1 -]/g, '-')
  texto = texto.replace(/-+/g, '-')
  texto = texto.replace(/\s+/g, ' ')
  return texto
}

const formatearNuevaUbicacion = () => {
  if (!nuevaUbicacion.value) return
  let texto = nuevaUbicacion.value.trim().toUpperCase()
  texto = texto.replace(/\s+/g, '-')
  nuevaUbicacion.value = texto
}

const manejarDobleEspacio = (evento) => {
  if (evento.key !== ' ') return
  const tiempoActual = Date.now()
  const diferencia = tiempoActual - ultimoEspacioTiempo.value
  if (diferencia < 300 && diferencia > 0) {
    evento.preventDefault()
    const posicion = evento.target.selectionStart
    const textoActual = busquedaArticulo.value
    const textoAntes = textoActual.substring(0, posicion - 1)
    const textoDespues = textoActual.substring(posicion)
    busquedaArticulo.value = textoAntes + '-' + textoDespues
    nextTick(() => {
      if (inputBusquedaRef.value) {
        inputBusquedaRef.value.setSelectionRange(posicion, posicion)
      }
    })
    ultimoEspacioTiempo.value = 0
  } else {
    ultimoEspacioTiempo.value = tiempoActual
  }
}

const manejarInputBusqueda = (evento) => {
  codigoConfirmado.value = ''
  seleccionRecienteDesdeBuscador.value = false
  normalizarInputPreservandoCursor({
    evento,
    normalizarValor: normalizarTextoBusqueda,
    asignarValor: (valor) => {
      busquedaArticulo.value = valor
    },
    referenciaInput: inputBusquedaRef,
  })
  mostrarBuscador.value =
    inputEnfocado.value && busquedaArticulo.value.length >= 3 && baseDatosCargada.value
}

const manejarEnfoqueBusqueda = () => {
  inputEnfocado.value = true
  if (seleccionRecienteDesdeBuscador.value) {
    inputBusquedaRef.value?.select()
    seleccionRecienteDesdeBuscador.value = false
  }
  mostrarBuscador.value = busquedaArticulo.value.length >= 3 && baseDatosCargada.value
}

const manejarDesenfoqueBusqueda = () => {
  inputEnfocado.value = false
  setTimeout(() => {
    if (!inputEnfocado.value) {
      mostrarBuscador.value = false
    }
  }, 200)
}

const buscarEnBase = (textoBusqueda) => obtenerArticuloExacto({
  articulos: obtenerArticulosCargados(),
  busqueda: textoBusqueda,
  contextoBusqueda: contextoBusqueda.value,
})

function mostrarCodigoInexistente(codigo) {
  busquedaArticulo.value = codigo
  codigoConfirmado.value = codigo
  seleccionRecienteDesdeBuscador.value = false
  articuloConsultado.value = {
    codigo,
    nombre: 'Artículo inexistente',
    ubicacionAntigua: '',
    stock: 0,
    inexistente: true,
    historialUbicaciones: obtenerHistorialUbicaciones(codigo),
  }
  cerrarPanelesEnvio()
  mostrarBuscador.value = false
  mostrarEditorUbicacion.value = false
  nuevaUbicacion.value = ''
}

function navegarConsulta(direccion) {
  const indiceNuevo = indiceConsulta.value + direccion
  if (indiceNuevo < 0 || indiceNuevo >= historialConsultas.value.length) return
  if (!obtenerEstadoCarga().cargado) {
    Notify.create({ type: 'warning', message: 'Cargá el Excel antes de consultar el historial', position: 'top' })
    return
  }
  const codigo = historialConsultas.value[indiceNuevo]
  const coincidencias = obtenerArticulosCargados().filter((articulo) => String(articulo.codigo || '').trim().toUpperCase() === codigo)
  const articulosDistintos = [...new Map(coincidencias.map((articulo) => [JSON.stringify([
    articulo.codigo,
    articulo.nombre,
    articulo.ubicacionAntigua,
    articulo.stock,
    articulo.historialUbicaciones,
  ]), articulo])).values()]
  if (articulosDistintos.length > 1) {
    indiceDuplicadoPendiente.value = indiceNuevo
    opcionesDuplicadas.value = articulosDistintos
    return
  }
  indiceConsulta.value = indiceNuevo
  if (articulosDistintos.length) seleccionarArticulo(articulosDistintos[0], { registrarEnHistorial: false })
  else mostrarCodigoInexistente(codigo)
}

function cancelarDuplicadoHistorial() {
  opcionesDuplicadas.value = []
  indiceDuplicadoPendiente.value = null
}

function seleccionarDuplicadoHistorial(articulo) {
  if (indiceDuplicadoPendiente.value === null) return
  indiceConsulta.value = indiceDuplicadoPendiente.value
  cancelarDuplicadoHistorial()
  seleccionarArticulo(articulo, { registrarEnHistorial: false })
}

async function actualizarContextoBusqueda(valor) {
  contextoBusqueda.value = valor
  try {
    await guardarContextoArticulo(AMBITOS_CONTEXTO_ARTICULO.CONSULTA_UBICACION, valor)
  } catch {
    Notify.create({ type: 'negative', message: 'No se pudo guardar el contexto de búsqueda', position: 'top' })
  }
}

const buscarArticuloExacto = () => {
  if (!baseDatosCargada.value) {
    Notify.create({
      type: 'warning',
      message: 'Primero carga el archivo Excel para consultar ubicaciones',
      position: 'top',
      timeout: 2500,
    })
    return
  }

  const busquedaActual = busquedaArticulo.value.trim().toUpperCase()
  if (!busquedaActual) return
  if (busquedaActual !== codigoConfirmado.value) {
    const { opciones } = resolverBusquedaArticuloConPrefijo({
      articulos: obtenerArticulosCargados(),
      busqueda: busquedaActual,
    })
    if (opciones.length > 1) {
      articuloConsultado.value = null
      mostrarBuscador.value = true
      return
    }
    if (opciones.length === 1) {
      seleccionarArticulo(opciones[0])
      return
    }
  }
  const articulo = buscarEnBase(busquedaActual)
  if (!articulo) {
    registrarConsulta(busquedaActual)
    mostrarCodigoInexistente(busquedaActual)
    Notify.create({
      type: 'warning',
      message: 'Artículo inexistente en la base cargada',
      position: 'top',
      timeout: 2200,
    })
    return
  }

  const historial = obtenerHistorialUbicaciones(articulo.codigo)
  articuloConsultado.value = { ...articulo, historialUbicaciones: historial }
  registrarConsulta(articulo.codigo)
  cerrarPanelesEnvio()
  mostrarEditorUbicacion.value = false
  nuevaUbicacion.value = ''
}

const copiarBusquedaActual = async () => {
  const texto = String(busquedaArticulo.value || '')
  if (!texto) return
  textoCopiadoBusqueda.value = texto
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto)
    }
  } catch (error) {
    console.warn('[ConsultaDeUbicacion] No se pudo copiar al portapapeles:', error)
  }
}

const seleccionarArticulo = (articulo, opciones = {}) => {
  const { esAutoseleccionEscaner = false, registrarEnHistorial = true } = opciones
  const historial = obtenerHistorialUbicaciones(articulo.codigo)
  busquedaArticulo.value = articulo.codigo
  codigoConfirmado.value = articulo.codigo.trim().toUpperCase()
  seleccionRecienteDesdeBuscador.value = true
  articuloConsultado.value = { ...articulo, historialUbicaciones: historial }
  if (registrarEnHistorial) registrarConsulta(articulo.codigo)
  cerrarPanelesEnvio()
  mostrarBuscador.value = esAutoseleccionEscaner
  inputEnfocado.value = esAutoseleccionEscaner
  mostrarEditorUbicacion.value = false
  nuevaUbicacion.value = ''
}

const manejarEstadoBuscador = (estado) => {
  if (estado?.opcionesConPrefijo?.length > 1) {
    articuloConsultado.value = null
    return
  }
  if (
    !estado?.baseDatosCargada ||
    !estado?.busquedaValida ||
    estado.tipoCoincidenciaUnica !== 'codigo-escaneado' ||
    !estado.articuloUnico
  ) {
    return
  }
  if (articuloConsultado.value?.codigo === estado.articuloUnico.codigo) return
  seleccionarArticulo(estado.articuloUnico, { esAutoseleccionEscaner: true })
}

const abrirCamara = () => {
  if (!baseDatosCargada.value) {
    Notify.create({
      type: 'warning',
      message: 'Carga el Excel antes de escanear artículos',
      position: 'top',
      timeout: 2200,
    })
    return
  }
  mostrarCamara.value = true
}

const cerrarCamara = () => {
  mostrarCamara.value = false
}

const procesarCodigosEscaneados = (codigos, articuloResuelto = null) => {
  cerrarCamara()
  if (!Array.isArray(codigos) || codigos.length === 0) return

  const codigoPrincipal = codigos[0]
  if (articuloResuelto) {
    seleccionarArticulo(articuloResuelto, { esAutoseleccionEscaner: true })
    return
  }
  busquedaArticulo.value = codigoPrincipal
  seleccionRecienteDesdeBuscador.value = false
  const articulo = buscarEnBase(codigoPrincipal) || {
    codigo: codigoPrincipal,
    nombre: 'Artículo inexistente',
    ubicacionAntigua: '',
    stock: 0,
    inexistente: true,
  }

  const historial = obtenerHistorialUbicaciones(articulo.codigo)
  articuloConsultado.value = { ...articulo, historialUbicaciones: historial }
  registrarConsulta(articulo.codigo)
  cerrarPanelesEnvio()
  mostrarEditorUbicacion.value = false
  nuevaUbicacion.value = ''
}

const alternarEditorUbicacion = async () => {
  mostrarEditorUbicacion.value = !mostrarEditorUbicacion.value
  if (mostrarEditorUbicacion.value) {
    nuevaUbicacion.value = ''
    await nextTick()
    inputNuevaUbicacionRef.value?.focus()
  }
}

const guardarNuevaUbicacion = async () => {
  if (!articuloConsultado.value?.codigo) return
  formatearNuevaUbicacion()
  if (!nuevaUbicacion.value) {
    Notify.create({
      type: 'warning',
      message: 'Ingresa una ubicación nueva antes de guardar',
      position: 'top',
      timeout: 2200,
    })
    return
  }

  const ubicacionReferencia = await obtenerUbicacionActualConsulta(articuloConsultado.value)
  const ubicacionNueva = nuevaUbicacion.value.trim().toUpperCase()
  if ((ubicacionReferencia || '').trim().toUpperCase() === ubicacionNueva) {
    Notify.create({
      type: 'warning',
      message: 'La ubicación nueva es igual a la última conocida',
      position: 'top',
      timeout: 2200,
    })
    return
  }

  const resultado = await registrarUbicacionArticulo(
    articuloConsultado.value.codigo,
    ubicacionNueva,
  )
  if (!resultado.exito) {
    Notify.create({
      type: 'negative',
      message: resultado.mensaje || 'No se pudo actualizar la ubicación',
      position: 'top',
      timeout: 2600,
    })
    return
  }

  const historialActualizado = obtenerHistorialUbicaciones(articuloConsultado.value.codigo)
  articuloConsultado.value = {
    ...articuloConsultado.value,
    historialUbicaciones: historialActualizado,
  }
  if (textoCopiadoBusqueda.value) {
    busquedaArticulo.value = textoCopiadoBusqueda.value
  }
  inputNuevaUbicacionRef.value?.blur()
  mostrarEditorUbicacion.value = false
  nuevaUbicacion.value = ''
  await nextTick()
  const bloqueBuscador = bloqueBuscadorRef.value
  if (bloqueBuscador) {
    const alturaEncabezado = document.querySelector('.q-header')?.getBoundingClientRect().height || 0
    const limiteSuperior = (window.visualViewport?.offsetTop || 0) + alturaEncabezado + 6
    window.scrollTo({
      top: Math.max(0, window.scrollY + bloqueBuscador.getBoundingClientRect().top - limiteSuperior),
      behavior: 'smooth',
    })
  }

  Notify.create({
    type: 'positive',
    message: 'Ubicación actualizada y agregada a Ubicaciones para enviar',
    position: 'top',
    timeout: 2600,
  })
}

const manejarModalAbierto = () => {
  modalActivo.value = true
}

const manejarModalCerrado = () => {
  modalActivo.value = false
}

function cerrarPasoAtrasNativo() {
  if (mostrarCamara.value) {
    if (camaraEscaneoRef.value?.cancelarEleccionPendiente()) return true
    cerrarCamara()
    modalActivo.value = false
    return true
  }
  if (mostrarEditorUbicacion.value) {
    mostrarEditorUbicacion.value = false
    nuevaUbicacion.value = ''
    return true
  }
  if (mostrarEnvioListado.value || mostrarEnvioEtiquetas.value) {
    cerrarPanelesEnvio()
    return true
  }
  if (mostrarBuscador.value) {
    mostrarBuscador.value = false
    return true
  }
  return false
}

watch(configuracionBarra, actualizarConfiguracionBarra, { deep: true })

onMounted(async () => {
  document.documentElement.classList.add('consulta-ubicacion-sin-barra')
  contextoBusqueda.value = await obtenerContextoArticulo(AMBITOS_CONTEXTO_ARTICULO.CONSULTA_UBICACION)
  actualizarEstadoBaseDatos()
  actualizarConfiguracionBarra()
  intervaloBaseDatos = setInterval(() => {
    actualizarEstadoBaseDatos()
  }, 1000)
})

onUnmounted(() => {
  document.documentElement.classList.remove('consulta-ubicacion-sin-barra')
  if (intervaloBaseDatos) {
    clearInterval(intervaloBaseDatos)
  }

  emit(
    'configurar-barra',
    {
      mostrarAgregar: false,
      mostrarEnviar: false,
      puedeEnviar: false,
      botonesPersonalizados: [],
      modalActivo: false,
    },
    null,
  )
})
</script>

<style scoped>
:global(html.consulta-ubicacion-sin-barra) { scrollbar-width: none; -ms-overflow-style: none; }
:global(html.consulta-ubicacion-sin-barra::-webkit-scrollbar) { display: none; }
.selector-modo-consulta { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
.selector-modo-consulta button, .formulario-estante button { flex: 1; padding: 0.7rem; border: 1px solid var(--color-borde); border-radius: 8px; color: var(--color-texto-principal); background: var(--color-superficie); cursor: pointer; }
.selector-modo-consulta button[aria-pressed="true"] { color: var(--color-primario-claro); border-color: var(--color-primario-claro); }
.formulario-estante { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
.formulario-estante label { width: 100%; }
.formulario-estante input { flex: 3; min-width: 0; padding: 14px 12px; border: 1px solid var(--color-borde); border-radius: 8px; color: var(--color-texto-principal); caret-color: var(--color-texto-principal); background: var(--color-fondo); font-size: 1rem; outline: none; transition: border-color 0.2s ease; }
.formulario-estante input:focus { border-color: var(--color-primario); }
.formulario-estante input:-webkit-autofill { -webkit-text-fill-color: var(--color-texto-principal); box-shadow: 0 0 0 1000px var(--color-fondo) inset; }
.consulta-estante h3 { font-size: 1.1rem; margin-bottom: 0.25rem; }
.resultados-estante { display: grid; gap: 0.5rem; list-style: none; padding: 0; }
.resultados-estante li { display: flex; flex-direction: column; gap: 0.35rem; padding: 0.75rem; border: 1px solid var(--color-borde); border-radius: 8px; background: var(--color-fondo); overflow-wrap: anywhere; }
.datos-articulo-estante { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 0.75rem; color: var(--color-texto-secundario); }
.aclaracion-ubicacion { display: block; color: var(--color-texto-secundario); font-size: 0.8rem; }
.sugerencias-pisos p { margin: 0 0 0.5rem; color: var(--color-texto-secundario); }
.opciones-pisos { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.opciones-pisos button { padding: 0.6rem 0.75rem; border: 1px solid var(--color-primario); border-radius: 8px; background: var(--color-fondo); color: var(--color-primario-claro); cursor: pointer; }
.botones-envio-estante { display: flex; flex-wrap: wrap; gap: 0.6rem; }
.botones-envio-estante .boton-accion-general { flex: 1 1 190px; width: auto; height: auto; min-height: 44px; justify-content: center; }
.botones-envio-estante .boton-accion-general:disabled { opacity: 0.55; cursor: not-allowed; }
.icono-stock-estante { color: var(--color-primario); }
.navegacion-consultas { display: flex; gap: 0.6rem; margin-top: 0.75rem; }
.navegacion-consultas button { display: flex; flex: 1; align-items: center; justify-content: center; gap: 0.25rem; min-width: 0; min-height: 44px; padding: 0.65rem; border: 1px solid var(--color-borde); border-radius: 8px; background: var(--color-fondo); color: var(--color-texto-principal); font-weight: 600; cursor: pointer; }
.navegacion-consultas button:hover, .navegacion-consultas button:focus-visible { border-color: var(--color-primario); }
.navegacion-historial-enter-active, .navegacion-historial-leave-active, .navegacion-historial-move { transition: opacity 0.2s ease, transform 0.2s ease; }
.navegacion-historial-enter-from, .navegacion-historial-leave-to { opacity: 0; transform: translateY(-6px); }
.navegacion-historial-leave-active { position: absolute; pointer-events: none; }

.contenedor-consulta {
  background-color: var(--color-superficie);
  padding: 1rem;
  padding-bottom: 120px;
  border-radius: 12px;
  border: 1px solid var(--color-borde);
  max-width: 900px;
  margin: 20px auto;
}
.titulo-consulta {
  text-align: center;
  color: var(--color-primario);
  font-size: 2rem;
  font-weight: bold;
  margin: 0 0 1rem 0;
}
.bloque-buscador {
  margin-top: 1rem;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.6rem;
  align-items: center;
  transition: all 0.35s ease;
}
.bloque-buscador :deep(.campo-contexto-articulo) {
  grid-column: 1 / -1;
  width: 100%;
  min-width: 0;
  margin-bottom: 0;
}
.bloque-buscador-con-resultado {
  margin-top: 0.4rem;
}
.campo-buscador {
  position: relative;
}
.input-buscador {
  width: 100%;
  padding: 14px 40px 14px 12px;
  border-radius: 8px;
  border: 1px solid var(--color-borde);
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s ease;
}
.boton-copiar-busqueda {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--color-texto-secundario);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  opacity: 0.6;
  transition: all 0.2s ease;
}
.boton-copiar-busqueda:hover {
  opacity: 1;
  color: var(--color-acento);
  transform: translateY(-50%) scale(1.08);
}
.input-buscador:focus {
  border-color: var(--color-primario);
}
.boton-camara {
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  color: var(--color-texto-principal);
  width: 50px;
  height: 50px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: all 0.25s ease;
}
.boton-camara:hover {
  border-color: var(--color-primario);
}
.resultado-consulta {
  margin-top: 1rem;
}
.contenedor-resultados-consulta { display: flow-root; position: relative; }
.tarjeta-resultado {
  background: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-radius: 12px;
  padding: 1rem;
}
.tarjeta-sl-neon {
  border-color: var(--color-neon-sl-borde);
  box-shadow: 0 0 12px var(--color-neon-sl-sombra), 0 0 24px var(--color-neon-sl-sombra);
}
.encabezado-resultado {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.boton-compartir-whatsapp {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid var(--color-borde);
  border-radius: 8px;
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  cursor: pointer;
}
.boton-compartir-whatsapp:hover,
.boton-compartir-whatsapp:focus-visible {
  border-color: var(--color-primario);
  color: var(--color-primario-claro);
}
.etiqueta-resultado {
  margin: 0;
  color: var(--color-texto-secundario);
  font-size: 0.85rem;
}
.lista-historial-ubicaciones {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.4rem;
}
.valor-ubicacion {
  margin: 0;
  color: var(--color-primario);
  font-size: clamp(1.4rem, 6vw, 2.2rem);
  font-weight: 800;
  line-height: 1.05;
}
.texto-sl-neon {
  color: var(--color-neon-sl-texto);
  text-shadow: 0 0 8px var(--color-neon-sl-sombra), 0 0 16px var(--color-neon-sl-sombra);
}
.ubicacion-original {
  margin: 0.5rem 0 0.7rem 0;
  color: var(--color-texto-secundario);
  font-size: 0.9rem;
}
.valor-nombre {
  margin: 0;
  color: var(--color-texto-principal);
  font-size: clamp(1rem, 4.5vw, 1.6rem);
  font-weight: 700;
}
.valor-codigo {
  margin: 0.3rem 0 0 0;
  color: var(--color-texto-secundario);
  font-size: clamp(0.95rem, 3.8vw, 1.1rem);
  font-weight: 600;
}
.valor-stock-excel {
  margin: 0.3rem 0 0 0;
  color: var(--color-texto-secundario);
  font-size: 0.95rem;
  font-weight: 600;
}
.boton-actualizar-ubicacion {
  margin-top: 0.75rem;
  width: 100%;
  border: 1px solid var(--color-borde);
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  border-radius: 8px;
  padding: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
}
.boton-actualizar-ubicacion:hover {
  border-color: var(--color-primario);
}
.acciones-envio-consulta {
  display: grid;
  gap: 0.6rem;
  margin-top: 0.7rem;
}
.accion-desplegable-consulta {
  display: grid;
  gap: 0.5rem;
  min-width: 0;
}
.boton-accion-consulta,
.boton-confirmar-envio {
  width: 100%;
  min-height: 44px;
  padding: 0.7rem;
  border: 1px solid var(--color-borde);
  border-radius: 8px;
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  font-weight: 600;
  cursor: pointer;
}
.boton-accion-consulta:hover,
.boton-confirmar-envio:hover {
  border-color: var(--color-primario);
}
.boton-accion-consulta:disabled,
.boton-confirmar-envio:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.panel-envio-consulta {
  display: grid;
  gap: 0.65rem;
  min-width: 0;
  padding: 0.8rem;
  border: 1px solid var(--color-borde);
  border-radius: 8px;
}
.panel-envio-consulta label {
  color: var(--color-texto-secundario);
  font-weight: 600;
}
.controles-copias-consulta {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  gap: 0.5rem;
}
.boton-cantidad-consulta {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0;
  border: 1px solid var(--color-borde);
  border-radius: 8px;
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  cursor: pointer;
}
.boton-cantidad-consulta:hover:not(:disabled) {
  border-color: var(--color-primario);
}
.boton-cantidad-consulta:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.input-copias-consulta {
  width: 100%;
  min-height: 44px;
  padding: 0.6rem;
  border: 1px solid var(--color-borde);
  border-radius: 8px;
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  font-size: 1rem;
  text-align: center;
  appearance: textfield;
  -moz-appearance: textfield;
}
.input-copias-consulta::-webkit-outer-spin-button,
.input-copias-consulta::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.boton-confirmar-envio {
  background: var(--color-primario);
}
.editor-ubicacion {
  margin-top: 0.7rem;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.6rem;
  align-items: center;
}
.campo-editor {
  position: relative;
}
.input-ubicacion {
  width: 100%;
  padding: 14px 38px 14px 12px;
  border-radius: 8px;
  border: 1px solid var(--color-borde);
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  font-size: 1rem;
  outline: none;
}
.input-ubicacion:focus {
  border-color: var(--color-primario);
}
.boton-limpiar-ubicacion {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--color-texto-secundario);
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 0;
}
.boton-guardar-ubicacion {
  background: var(--color-exito);
  color: var(--color-texto-principal);
  border: none;
  border-radius: 8px;
  padding: 14px 16px;
  font-weight: 700;
  cursor: pointer;
}
.mostrar-editor-enter-active,
.mostrar-editor-leave-active {
  transition: all 0.3s ease;
  overflow: hidden;
}
.mostrar-editor-enter-from,
.mostrar-editor-leave-to {
  opacity: 0;
  transform: translateY(10px);
  max-height: 0;
}
.mostrar-editor-enter-to,
.mostrar-editor-leave-from {
  opacity: 1;
  transform: translateY(0);
  max-height: 900px;
}
.mostrar-resultado-enter-active, .mostrar-resultado-leave-active { transition: opacity 0.2s ease; }
.mostrar-resultado-enter-from, .mostrar-resultado-leave-to { opacity: 0; }
.mostrar-resultado-leave-active { position: absolute; inset-inline: 0; top: 0; pointer-events: none; }
@media (max-width: 600px) {
  .contenedor-consulta {
    padding: 0.75rem;
    margin: 12px;
  }
  .titulo-consulta {
    font-size: 1.6rem;
  }
  .editor-ubicacion {
    grid-template-columns: 1fr;
  }
}
</style>
