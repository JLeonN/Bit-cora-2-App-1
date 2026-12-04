export function normalizarUbicacionEtiqueta(valor) {
  const ubicacion = String(valor || '').trim().toUpperCase().replace(/\s+/g, '-')
  return ['SU', 'SIN-UBICACIÓN', 'SIN-UBICACION'].includes(ubicacion) ? '' : ubicacion
}
