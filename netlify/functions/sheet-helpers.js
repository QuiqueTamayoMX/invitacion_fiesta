const HEADER_ALIASES = {
  CODIGO: ['Codigo', 'Código'],
  NOMBRE: ['Nombre'],
  SAVE_DATE: ['Save_the_date'],
  ASIGNADOS: ['Boletos_Asignados'],
  CONFIRMADOS: ['Boletos_Confirmados'],
  NOMBRE_COMPLETO: ['Nombre_Completo'],
  CORREO: ['Correo'],
  TELEFONO: ['Teléfono', 'Telefono'],
  ESTATUS: ['Estatus'],
  CONJUNTO: ['Conjunto'],
  PRIORIDAD: ['Prioridad'],
  SELFIE_URL: ['Selfie_URL'],
};

function normalizeHeader(value) {
  return String(value || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function buildColumnMap(headers) {
  const normalized = headers.map(normalizeHeader);
  return Object.fromEntries(
    Object.entries(HEADER_ALIASES).map(([key, aliases]) => {
      const index = aliases
        .map(normalizeHeader)
        .map(alias => normalized.indexOf(alias))
        .find(i => i !== -1);
      return [key, index ?? -1];
    })
  );
}

function requireColumns(col, keys) {
  const missing = keys.filter(key => col[key] === -1);
  if (missing.length) {
    throw new Error(`Faltan columnas requeridas en Directorio: ${missing.join(', ')}`);
  }
}

function columnLetter(index) {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const mod = (n - 1) % 26;
    out = String.fromCharCode(65 + mod) + out;
    n = Math.floor((n - mod) / 26);
  }
  return out;
}

module.exports = { buildColumnMap, columnLetter, requireColumns };
