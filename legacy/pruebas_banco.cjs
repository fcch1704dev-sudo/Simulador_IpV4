/* pruebas.js — Prueba automática del motor con los 100 ejercicios del banco,
 * los 4 ejemplos del documento "Cómo obtener…" y casos inválidos.
 * Uso:  node pruebas/pruebas.js        (desde la carpeta Simulador)
 * Genera pruebas/resultados.json, que alimenta la Matriz de Validación. */
const fs = require('fs');
const path = require('path');
const C = require('./calculos.cjs');

const casos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'tests', 'casos_banco.json'), 'utf8'));
const resultados = [];

// Compara la tabla del motor con la esperada (solo filas reales, sin la fila "⋮")
function compararTabla(obtenida, esperada) {
  const filas = obtenida.filter(f => !f.salto);
  if (filas.length !== esperada.length) return `filas: ${filas.length} ≠ ${esperada.length}`;
  for (let i = 0; i < filas.length; i++) {
    for (const k of ['ordinal', 'indice', 'red', 'primera', 'ultima', 'broadcast', 'mascara'])
      if (String(filas[i][k]) !== String(esperada[i][k])) return `fila ${esperada[i].ordinal} ${k}: ${filas[i][k]} ≠ ${esperada[i][k]}`;
  }
  return null;
}

function resumen(tabla) { const f = tabla.filter(x => !x.salto); return `${f.length} filas; 1.ª ${f[0].red} … últ. ${f[f.length - 1].broadcast}`; }

for (const c of casos) {
  let obtenido = {}, error = null;
  try {
    const e = c.entrada, x = c.esperado;
    switch (c.tipo) {
      case 'dec2bin': { const r = C.decimalABinario(e[0]); obtenido = { binario: r.binario }; break; }
      case 'bin2dec': { const r = C.binarioADecimal(e[0]); obtenido = { decimal: r.decimal }; break; }
      case 'clase': { const r = C.clasificar(e[0]); obtenido = { clase: r.clase, prefijo: r.prefijo, tipo: r.tipo, red: r.red }; break; }
      case 'mascara': {
        const p = C.parseMascara(e[1]); const r = C.datosMascara(e[0], p);
        obtenido = { mascara: r.mascara, prefijo: r.prefijo, subredes: r.subredes, utilizables: r.utilizables, salto: r.salto, octeto: r.saltoOcteto }; break;
      }
      case 'analizar': { const r = C.analizarIP(e[0], e[1]); obtenido = { red: r.red, broadcast: r.broadcast, primera: r.primera, ultima: r.ultima }; break; }
      case 'subredes': { const r = C.porSubredes(e[0], e[1]); error = compararTabla(r.tabla, x.tabla); obtenido = { tabla: resumen(r.tabla), mascara: r.mascara }; break; }
      case 'hosts': { const r = C.porHosts(e[0], e[1]); error = compararTabla(r.tabla, x.tabla); obtenido = { tabla: resumen(r.tabla), mascara: r.mascara }; break; }
      case 'combinado': {
        const r = C.combinado(e[0], e[1], e[2]);
        const t = r.viable ? r.tabla : r.propuesta.tabla;
        if (r.viable !== x.viable) error = `viable: ${r.viable} ≠ ${x.viable}`;
        else error = compararTabla(t, x.tabla);
        obtenido = { viable: r.viable, tabla: resumen(t), red: r.viable ? r.red : r.propuesta.redPropuesta }; break;
      }
      case 'numeroHost': { const r = C.numeroDeHost(e[0], e[1]); obtenido = { numero: r.numero }; break; }
      case 'ipHost': { const r = C.ipDeHost(e[0], e[1], e[2]); obtenido = { ip: r.ip }; break; }
      case 'subredHost': { const r = C.subredDeHost(e[0], e[1]); obtenido = { indice: r.indice, ordinal: r.ordinal }; break; }
      case 'localizar': { const r = C.localizarSubred(e[0], e[1], e[2]); obtenido = { red: r.red, broadcast: r.broadcast }; break; }
    }
    if (!error && !['subredes', 'hosts', 'combinado'].includes(c.tipo))
      for (const k of Object.keys(c.esperado))
        if (String(obtenido[k]) !== String(c.esperado[k])) { error = `${k}: ${obtenido[k]} ≠ ${c.esperado[k]}`; break; }
  } catch (ex) { error = 'excepción: ' + ex.message; }
  resultados.push({ n: c.n, tipo: c.tipo, entrada: c.entrada, esperado: c.esperado.tabla ? `${c.esperado.tabla.length} filas` : c.esperado, obtenido, ok: !error, detalle: error });
}

// Casos inválidos: el motor debe RECHAZARLOS con un mensaje claro (requerimiento 23)
const invalidos = [
  ['IP con octeto > 255', () => C.analizarIP('192.168.1.300', '/24')],
  ['IP incompleta', () => C.analizarIP('192.168.1', '/24')],
  ['IP con letras', () => C.decimalABinario('192.abc.1.1')],
  ['Máscara no contigua', () => C.analizarIP('192.168.1.10', '255.255.0.255')],
  ['Prefijo /31 sin hosts', () => C.analizarIP('192.168.1.10', '/31')],
  ['Prefijo menor que la clase', () => C.analizarIP('192.168.1.10', '/20')],
  ['Binario con 7 bits', () => C.binarioADecimal('1100000.10101000.00000001.00010100')],
  ['Clase D en subnetting', () => C.porSubredes('224.0.0.0', 4)],
  ['Subredes imposibles en clase C', () => C.porSubredes('192.168.1.0', 128)],
  ['Hosts fuera de rango en clase C', () => C.porHosts('192.168.1.0', 300)],
  ['Número de host fuera de rango', () => C.ipDeHost('192.168.1.0', '/24', 255)],
  ['Subred N fuera de rango', () => C.localizarSubred('192.168.0.0', '/26', 5)],
  ['IP de red como host', () => C.numeroDeHost('192.168.1.64', '/26')],
  ['Cantidad negativa', () => C.porHosts('10.0.0.0', '-5')],
];
for (const [nombre, f] of invalidos) {
  let ok = false, msg = '';
  try { f(); msg = 'NO fue rechazado'; } catch (ex) { ok = !!ex.entrada; msg = ex.message; }
  resultados.push({ n: 'INV', tipo: 'invalido', entrada: nombre, ok, detalle: msg });
}
// Combinado no viable debe dar demostración + propuesta
{ const r = C.combinado('192.168.40.0', 10, 25);
  resultados.push({ n: 'INV', tipo: 'invalido', entrada: 'Requerimiento imposible (Ej. 94) detectado', ok: r.viable === false && !!r.propuesta, detalle: `NO VIABLE: ${r.s}+${r.h} > ${r.bitsDisponibles}; propuesta ${r.propuesta && r.propuesta.redPropuesta} /${r.propuesta && r.propuesta.prefijo}` }); }

fs.writeFileSync(path.join(__dirname, 'resultados.json'), JSON.stringify(resultados, null, 1));
const ok = resultados.filter(r => r.ok).length;
const porTipo = {};
for (const r of resultados) { porTipo[r.tipo] = porTipo[r.tipo] || [0, 0]; porTipo[r.tipo][1]++; if (r.ok) porTipo[r.tipo][0]++; }
console.log(`Resultado: ${ok}/${resultados.length} pruebas correctas`);
for (const [t, [a, b]] of Object.entries(porTipo)) console.log(`  ${t.padEnd(11)} ${a}/${b}`);
for (const r of resultados.filter(r => !r.ok)) console.log('  ✘', r.n, r.tipo, JSON.stringify(r.entrada), '→', r.detalle);
