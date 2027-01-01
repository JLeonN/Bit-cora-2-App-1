<template>
  <section class="opciones-articulo-prefijo" aria-label="Elegí un artículo">
    <h3 v-if="mostrarTitulo">Elegí un artículo</h3>
    <button
      v-for="(articulo, indice) in opciones"
      :key="`${articulo.codigo}-${indice}`"
      type="button"
      class="opcion-articulo-prefijo"
      @mousedown.prevent
      @click="emit('articulo-seleccionado', articulo)"
    >
      <strong class="nombre-articulo-prefijo">{{ articulo.nombre }}</strong>
      <span class="codigo-articulo-prefijo">{{ articulo.codigo }}</span>
      <span class="dato-articulo-prefijo">Original Excel: {{ articulo.ubicacionAntigua || 'Sin ubicación' }}</span>
      <span class="dato-articulo-prefijo">Historial: {{ obtenerHistorial(articulo).join(', ') || 'Sin historial' }}</span>
      <span class="dato-articulo-prefijo">Stock del Excel: {{ articulo.stock === '' || articulo.stock == null ? 'Sin stock' : articulo.stock }}</span>
    </button>
  </section>
</template>

<script setup>
defineProps({
  opciones: { type: Array, default: () => [] },
  mostrarTitulo: { type: Boolean, default: true },
})

const emit = defineEmits(['articulo-seleccionado'])

function obtenerHistorial(articulo) {
  return Array.isArray(articulo.historialUbicaciones)
    ? [...articulo.historialUbicaciones].reverse().filter(Boolean)
    : []
}
</script>

<style scoped>
.opciones-articulo-prefijo{display:grid;gap:.5rem;padding:.6rem;background:var(--color-superficie)}
.opciones-articulo-prefijo h3{margin:.2rem;font-size:.9rem;color:var(--color-acento)}
.opcion-articulo-prefijo{display:grid;gap:.25rem;width:100%;min-width:0;padding:.65rem .75rem;text-align:left;color:var(--color-texto-principal);background:var(--color-fondo);border:1px solid var(--color-borde);border-radius:8px;font:inherit;cursor:pointer}
.opcion-articulo-prefijo:hover,.opcion-articulo-prefijo:focus-visible{border-color:var(--color-primario);outline:2px solid var(--color-primario);outline-offset:1px}
.nombre-articulo-prefijo,.codigo-articulo-prefijo,.dato-articulo-prefijo{overflow-wrap:anywhere}
.nombre-articulo-prefijo{font-size:1rem;line-height:1.25}
.codigo-articulo-prefijo{font-size:.85rem;font-weight:700;color:var(--color-primario-claro)}
.dato-articulo-prefijo{font-size:.8rem;color:var(--color-texto-secundario)}
</style>
