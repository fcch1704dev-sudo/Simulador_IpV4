/* ============================================================================
 * calculos.js — Motor de cálculo del Simulador IPv4 / Subnetting FLSM
 * Comunicación de Datos I · UPLA 2026-II
 *
 * Este archivo NO dibuja nada: solo calcula y devuelve resultados + los pasos
 * del procedimiento (para que la interfaz los muestre). Así se puede probar
 * de forma automática con los 100 ejercicios del banco (ver pruebas.js).
 *
 * Idea central: una IPv4 son 32 bits. La guardamos como un número entero
 * sin signo (0 … 4 294 967 295) y operamos con él:
 *   - máscara /p  = p unos seguidos de (32 − p) ceros
 *   - red         = IP AND máscara
 *   - broadcast   = red OR (NOT máscara)   → porción de host en unos
 *   - primera IP  = red + 1     · última IP = broadcast − 1
 * ==========================================================================*/
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- 1. Utilidades */

  // Error con mensaje en español para la validación de entradas (requerimiento 23)
  function ErrorEntrada(msg) { const e = new Error(msg); e.entrada = true; return e; }

  // Formatea números grandes con espacio de miles: 131072 → "131 072"
  function fmt(n) { return Number(n).toLocaleString('es-PE').replace(/,/g, ' ').replace(/ | /g, ' '); }

  // Valida y convierte "192.168.1.10" en entero de 32 bits
  function parseIP(txt) {
    if (typeof txt !== 'string') throw ErrorEntrada('Ingrese una dirección IPv4.');
    const s = txt.trim();
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(s))
      throw ErrorEntrada(`"${s}" no tiene el formato de una IPv4 (cuatro números separados por puntos).`);
    const oct = s.split('.').map(Number);
    oct.forEach((o, i) => {
      if (o > 255) throw ErrorEntrada(`El octeto ${i + 1} (${o}) es mayor que 255.`);
    });
    return ((oct[0] << 24) >>> 0) + (oct[1] << 16) + (oct[2] << 8) + oct[3];
  }

  const octetos = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const aIP = n => octetos(n >>> 0).join('.');
  const bin8 = o => o.toString(2).padStart(8, '0');
  const aBin = n => octetos(n >>> 0).map(bin8).join('.');

  // Máscara de p bits en entero (p = 0 … 32)
  const mascara = p => (p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);

  // Acepta "/26", "26" o "255.255.255.192" y devuelve el prefijo
  function parseMascara(txt) {
    const s = String(txt).trim().replace(/^\//, '');
    if (/^\d{1,2}$/.test(s)) {
      const p = Number(s);
      if (p < 1 || p > 30) throw ErrorEntrada(`El prefijo /${p} no es válido para subnetting (use /1 a /30).`);
      return p;
    }
    const m = parseIP(s);
    const b = aBin(m).replace(/\./g, '');
    if (!/^1*0*$/.test(b)) throw ErrorEntrada(`La máscara ${s} no es válida: los unos deben ser contiguos (${aBin(m)}).`);
    const p = b.indexOf('0') === -1 ? 32 : b.indexOf('0');
    if (p < 1 || p > 30) throw ErrorEntrada(`La máscara ${s} (/${p}) no deja hosts utilizables.`);
    return p;
  }

  function parseEntero(txt, nombre, min, max) {
    const s = String(txt).trim().replace(/[\s.,]/g, '');
    if (!/^\d+$/.test(s)) throw ErrorEntrada(`${nombre} debe ser un número entero positivo.`);
    const n = Number(s);
    if (n < min) throw ErrorEntrada(`${nombre} debe ser al menos ${min}.`);
    if (max !== undefined && n > max) throw ErrorEntrada(`${nombre} no puede ser mayor que ${fmt(max)}.`);
    return n;
  }

  /* ------------------------------------------- 2. Conversiones (requerimientos 1 y 2) */

  // Decimal → binario de un octeto por divisiones sucesivas entre 2
  function divisionesSucesivas(o) {
    const pasos = []; let q = o;
    if (q === 0) pasos.push({ n: 0, cociente: 0, resto: 0 });
    while (q > 0) { pasos.push({ n: q, cociente: Math.floor(q / 2), resto: q % 2 }); q = Math.floor(q / 2); }
    return pasos; // los restos leídos de abajo hacia arriba dan el binario
  }

  const POS = [128, 64, 32, 16, 8, 4, 2, 1];

  function decimalABinario(ipTxt) {
    const n = parseIP(ipTxt);
    const octs = octetos(n).map(o => {
      const b = bin8(o);
      const suma = POS.filter((v, i) => b[i] === '1');
      return { decimal: o, binario: b, divisiones: divisionesSucesivas(o), suma };
    });
    return { ip: aIP(n), binario: aBin(n), octetos: octs };
  }

  function binarioADecimal(binTxt) {
    const s = String(binTxt).trim();
    if (!/^[01]{8}(\.[01]{8}){3}$/.test(s))
      throw ErrorEntrada('Ingrese 32 bits en cuatro grupos de 8 separados por puntos (ej. 11000000.10101000.00000001.00010100).');
    const octs = s.split('.').map(b => {
      const valores = POS.filter((v, i) => b[i] === '1');
      return { binario: b, valores, decimal: valores.reduce((a, v) => a + v, 0) };
    });
    return { binario: s, decimal: octs.map(o => o.decimal).join('.'), octetos: octs };
  }

  /* ------------------------------- 3. Clase, tipo y máscara original (req. 3, 4, 5) */

  function clasificar(ipTxt) {
    const n = parseIP(ipTxt), o = octetos(n), b1 = bin8(o[0]);
    let clase, prefijo, regla;
    if (o[0] < 128) { clase = 'A'; prefijo = 8; regla = 'empieza con 0 (1–127)'; }
    else if (o[0] < 192) { clase = 'B'; prefijo = 16; regla = 'empieza con 10 (128–191)'; }
    else if (o[0] < 224) { clase = 'C'; prefijo = 24; regla = 'empieza con 110 (192–223)'; }
    else if (o[0] < 240) { clase = 'D'; prefijo = null; regla = 'empieza con 1110 (224–239): multicast'; }
    else { clase = 'E'; prefijo = null; regla = 'empieza con 1111 (240–255): experimental'; }

    // Tipo de dirección (público / privado / uso especial)
    let tipo, justificacion;
    if (o[0] === 10) { tipo = 'Privada'; justificacion = 'está dentro del rango privado 10.0.0.0 – 10.255.255.255'; }
    else if (o[0] === 172 && o[1] >= 16 && o[1] <= 31) { tipo = 'Privada'; justificacion = 'está dentro del rango privado 172.16.0.0 – 172.31.255.255'; }
    else if (o[0] === 192 && o[1] === 168) { tipo = 'Privada'; justificacion = 'está dentro del rango privado 192.168.0.0 – 192.168.255.255'; }
    else if (o[0] === 127) { tipo = 'Uso especial'; justificacion = 'loopback 127.0.0.0/8 (pruebas en el propio equipo)'; }
    else if (o[0] === 0) { tipo = 'Uso especial'; justificacion = '0.0.0.0/8 identifica "esta red"; no se asigna a hosts'; }
    else if (o[0] === 169 && o[1] === 254) { tipo = 'Uso especial'; justificacion = '169.254.0.0/16 enlace local (APIPA)'; }
    else if (n === 0xFFFFFFFF) { tipo = 'Uso especial'; justificacion = 'broadcast limitado 255.255.255.255'; }
    else if (clase === 'D' || clase === 'E') { tipo = 'Uso especial'; justificacion = `clase ${clase}: no se usa para hosts`; }
    else { tipo = 'Pública'; justificacion = 'no pertenece a ningún rango privado ni de uso especial'; }

    const r = { ip: aIP(n), primerOcteto: o[0], primerOctetoBin: b1, clase, regla, tipo, justificacion, prefijo };
    if (prefijo) {
      const m = mascara(prefijo);
      Object.assign(r, {
        mascara: aIP(m), mascaraBin: aBin(m), bitsRed: prefijo, bitsHost: 32 - prefijo,
        red: aIP((n & m) >>> 0), ipBin: aBin(n),
      });
    }
    return r;
  }

  // Clase A/B/C obligatoria para subnetting clásico
  function claseUtil(ipTxt) {
    const c = clasificar(ipTxt);
    if (!c.prefijo) throw ErrorEntrada(`${c.ip} es clase ${c.clase}; el subnetting clásico solo usa clases A, B y C.`);
    return c;
  }

  /* -------------------------------- 4. Máscara modificada y bits (req. 6, 7, 11–13) */

  // Calcula todo lo que depende de (red de clase, nuevo prefijo)
  function datosMascara(ipTxt, p) {
    const c = claseUtil(ipTxt);
    if (p < c.prefijo)
      throw ErrorEntrada(`El prefijo /${p} es menor que la máscara original /${c.prefijo} de la clase ${c.clase}; eso sería superneteo, no subnetting.`);
    const s = p - c.prefijo, h = 32 - p;
    const m = mascara(p);
    const oct = p === 32 ? 4 : Math.floor((p - 1) / 8) + 1;       // octeto donde termina la máscara
    const valorOct = octetos(m)[oct - 1];
    return {
      clase: c, prefijo: p, mascara: aIP(m), mascaraBin: aBin(m),
      bitsRedOriginal: c.prefijo, bitsPrestados: s, bitsHost: h,
      subredes: 2 ** s, direcciones: 2 ** h, utilizables: 2 ** h - 2,
      salto: 256 - valorOct, saltoOcteto: oct, bloque: 2 ** h,
      // distribución R/S/H bit por bit (para pintarla en colores)
      distribucion: Array.from({ length: 32 }, (_, i) => (i < c.prefijo ? 'R' : i < p ? 'S' : 'H')),
    };
  }

  /* ---------------------------- 5. Red, broadcast y rango de una IP (req. 14–17) */

  function analizarIP(ipTxt, mascaraTxt) {
    const n = parseIP(ipTxt), p = parseMascara(mascaraTxt);
    const d = datosMascara(ipTxt, p);
    const m = mascara(p);
    const red = (n & m) >>> 0;
    const bc = (red | (~m >>> 0)) >>> 0;
    const indice = Math.floor((red - (n & mascara(d.bitsRedOriginal))) / d.bloque);  // subred desde 0
    return Object.assign(d, {
      ip: aIP(n), ipBin: aBin(n),
      red: aIP(red), redBin: aBin(red),
      broadcast: aIP(bc), broadcastBin: aBin(bc),
      primera: aIP(red + 1), ultima: aIP(bc - 1),
      and: { ip: aBin(n), mascara: aBin(m), red: aBin(red) },
      indiceSubred: indice, ordinalSubred: indice + 1,
      numeroHost: n - red,                         // posición del host dentro de su subred
      esRed: n === red, esBroadcast: n === bc,
    });
  }

  /* ----------------------- 6. Subnetting por subredes / hosts / combinado (8–10) */

  // Menor s tal que 2^s ≥ n  (con los intentos, para mostrar el procedimiento)
  function bitsParaSubredes(n) {
    const intentos = []; let s = 0;
    while (2 ** s < n) { intentos.push({ s, valor: 2 ** s, ok: false }); s++; }
    s = Math.max(s, 1);
    intentos.push({ s, valor: 2 ** s, ok: true });
    return { s, intentos: intentos.filter(x => x.s >= 1) };
  }

  // Menor h tal que 2^h − 2 ≥ H
  function bitsParaHosts(H) {
    const intentos = []; let h = 2;
    while (2 ** h - 2 < H) { intentos.push({ h, valor: 2 ** h - 2, ok: false }); h++; }
    intentos.push({ h, valor: 2 ** h - 2, ok: true });
    return { h, intentos };
  }

  function porSubredes(redTxt, nTxt) {
    const c = claseUtil(redTxt);
    const n = parseEntero(nTxt, 'La cantidad de subredes', 1, 2 ** (30 - c.prefijo));
    const { s, intentos } = bitsParaSubredes(n);
    if (c.prefijo + s > 30)
      throw ErrorEntrada(`No es posible: ${fmt(n)} subredes necesitan ${s} bits y la clase ${c.clase} solo tiene ${32 - c.prefijo} bits de host (deben quedar al menos 2).`);
    const d = datosMascara(redTxt, c.prefijo + s);
    return Object.assign(d, {
      tipoCalculo: 'subredes', requeridas: n, intentos,
      adicionales: 2 ** s - n, red: c.red, redBin: aBin(parseIP(c.red)),
      tabla: tabla(c.red, d.prefijo, 2 ** s, 'resumen'),
    });
  }

  function porHosts(redTxt, HTxt) {
    const c = claseUtil(redTxt);
    const H = parseEntero(HTxt, 'La cantidad de hosts', 1, 2 ** (32 - c.prefijo - 1) - 2);
    const { h, intentos } = bitsParaHosts(H);
    const s = 32 - c.prefijo - h;
    if (s < 1)
      throw ErrorEntrada(`No es posible: ${fmt(H)} hosts necesitan ${h} bits y la clase ${c.clase} tiene ${32 - c.prefijo}; no queda ningún bit para subredes.`);
    const d = datosMascara(redTxt, c.prefijo + s);
    return Object.assign(d, {
      tipoCalculo: 'hosts', hostsRequeridos: H, intentos,
      ipAdicionales: d.utilizables - H, red: c.red, redBin: aBin(parseIP(c.red)),
      tabla: tabla(c.red, d.prefijo, 2 ** s, 'resumen'),
    });
  }

  // Ambos requerimientos a la vez (ejercicios integradores)
  function combinado(redTxt, nTxt, HTxt) {
    const c = claseUtil(redTxt);
    const n = parseEntero(nTxt, 'La cantidad de subredes', 1);
    const H = parseEntero(HTxt, 'La cantidad de hosts', 1);
    const bs = bitsParaSubredes(n), bh = bitsParaHosts(H);
    const disponibles = 32 - c.prefijo;
    const viable = bs.s + bh.h <= disponibles;
    const r = {
      tipoCalculo: 'combinado', clase: c, requeridas: n, hostsRequeridos: H,
      s: bs.s, h: bh.h, intentosS: bs.intentos, intentosH: bh.intentos,
      bitsDisponibles: disponibles, viable,
    };
    if (!viable) {
      // Demostración matemática y propuesta sin VLSM: pasar a una red privada de clase mayor
      r.demostracion = {
        conS: { hostBits: disponibles - bs.s, hosts: 2 ** (disponibles - bs.s) - 2 },
        conH: { subBits: disponibles - bh.h, subredes: 2 ** (disponibles - bh.h) },
      };
      const alternativa = c.clase === 'C' ? '172.16.0.0' : '10.0.0.0';
      if (c.clase === 'A' || bs.s + bh.h > 24) { r.propuesta = null; return r; }
      r.propuesta = combinado(alternativa, n, H);
      r.propuesta.redPropuesta = alternativa;
      return r;
    }
    const d = datosMascara(redTxt, c.prefijo + bs.s);
    return Object.assign(r, d, {
      red: c.red, redBin: aBin(parseIP(c.red)),
      adicionales: 2 ** bs.s - n, ipAdicionales: d.utilizables - H,
      tabla: tabla(c.red, d.prefijo, n, 'todas'),
    });
  }

  /* ------------------------------------------- 7. Tabla de direccionamiento (22) */

  // modo 'resumen' = primeras 5 y últimas 2 (si hay 7 o menos, todas) · 'todas' = las `total` primeras
  function tabla(redTxt, p, total, modo) {
    const base = parseIP(redTxt), bloque = 2 ** (32 - p), m = aIP(mascara(p));
    let indices;
    if (modo === 'todas' || total <= 7) indices = Array.from({ length: total }, (_, i) => i);
    else indices = [0, 1, 2, 3, 4, null, total - 2, total - 1];
    return indices.map(i => {
      if (i === null) return { salto: true, desde: 6, hasta: total - 2 };
      const red = base + i * bloque, bc = red + bloque - 1;
      return { indice: i, ordinal: i + 1, red: aIP(red), primera: aIP(red + 1), ultima: aIP(bc - 1), broadcast: aIP(bc), mascara: m };
    });
  }

  /* ------------------- 8. Operaciones del documento "Cómo obtener…" (req. 18–21) */

  // Valor de los bits en 1 de una porción, según su posición de derecha a izquierda
  function valoresPosicion(bits) {
    const L = bits.length, out = [];
    for (let i = 0; i < L; i++) if (bits[i] === '1') out.push({ posicion: L - i, valor: 2 ** (L - 1 - i) });
    return out;
  }

  // 18. Número de host a partir de su IP (porción de host → decimal)
  function numeroDeHost(ipTxt, mascaraTxt) {
    const n = parseIP(ipTxt), p = parseMascara(mascaraTxt), m = mascara(p);
    const bits = n.toString(2).padStart(32, '0');
    const host = bits.slice(p);
    const valores = valoresPosicion(host);
    const numero = valores.reduce((a, v) => a + v.valor, 0);
    const red = (n & m) >>> 0;
    if (numero === 0) throw ErrorEntrada(`${aIP(n)} /${p} es la dirección de red (porción de host en ceros), no un host.`);
    if (numero === 2 ** (32 - p) - 1) throw ErrorEntrada(`${aIP(n)} /${p} es la dirección de broadcast (porción de host en unos), no un host.`);
    return { ip: aIP(n), prefijo: p, bits, porcionRed: bits.slice(0, p), porcionHost: host, valores, numero, red: aIP(red) };
  }

  // 19. IP a partir del número de host
  function ipDeHost(redTxt, mascaraTxt, numTxt) {
    const p = parseMascara(mascaraTxt);
    const max = 2 ** (32 - p) - 2;
    const k = parseEntero(numTxt, 'El número de host', 1, max);
    const base = (parseIP(redTxt) & mascara(p)) >>> 0;
    const binK = k.toString(2);
    const host = binK.padStart(32 - p, '0');
    const ip = base + k;
    return {
      red: aIP(base), prefijo: p, numero: k, divisiones: divisionesNumero(k), binarioNumero: binK,
      porcionHost: host, rellenoCeros: 32 - p - binK.length, ip: aIP(ip), ipBin: aBin(ip),
    };
  }

  function divisionesNumero(k) {
    const out = []; let q = k;
    while (q > 0) { out.push({ n: q, cociente: Math.floor(q / 2), resto: q % 2 }); q = Math.floor(q / 2); }
    return out;
  }

  // 20. Número de subred a la que pertenece un host (bits de subred → decimal, +1)
  function subredDeHost(ipTxt, mascaraTxt) {
    const n = parseIP(ipTxt), p = parseMascara(mascaraTxt);
    const c = claseUtil(ipTxt);
    if (p <= c.prefijo) throw ErrorEntrada(`Con /${p} no hay bits de subred: la máscara original de la clase ${c.clase} es /${c.prefijo}.`);
    const bits = n.toString(2).padStart(32, '0');
    const sub = bits.slice(c.prefijo, p);
    const valores = valoresPosicion(sub);
    const indice = valores.reduce((a, v) => a + v.valor, 0);
    const a = analizarIP(ipTxt, '/' + p);
    return { ip: aIP(n), prefijo: p, clase: c.clase, bits, bitsRed: bits.slice(0, c.prefijo), bitsSubred: sub, bitsHost: bits.slice(p), valores, indice, ordinal: indice + 1, red: a.red, broadcast: a.broadcast };
  }

  // 21. Dirección de red y broadcast de la subred N (N desde 1; índice = N − 1)
  function localizarSubred(redTxt, mascaraTxt, ordTxt) {
    const p = parseMascara(mascaraTxt);
    const c = claseUtil(redTxt);
    if (p <= c.prefijo) throw ErrorEntrada(`Con /${p} no hay bits de subred (clase ${c.clase} usa /${c.prefijo}).`);
    const s = p - c.prefijo;
    const N = parseEntero(ordTxt, 'El número de subred', 1, 2 ** s);
    const indice = N - 1;
    const base = (parseIP(redTxt) & mascara(c.prefijo)) >>> 0;
    const red = base + indice * 2 ** (32 - p), bc = red + 2 ** (32 - p) - 1;
    return {
      redOriginal: aIP(base), prefijo: p, clase: c.clase, ordinal: N, indice,
      divisiones: divisionesNumero(indice), bitsSubred: indice.toString(2).padStart(s, '0'),
      red: aIP(red), redBin: aBin(red), broadcast: aIP(bc), broadcastBin: aBin(bc),
      primera: aIP(red + 1), ultima: aIP(bc - 1), mascara: aIP(mascara(p)),
      bitsRedOriginal: c.prefijo, bitsPrestados: s,
    };
  }

  const API = {
    fmt, parseIP, parseMascara, aIP, aBin, mascara, octetos,
    decimalABinario, binarioADecimal, clasificar, datosMascara, analizarIP,
    porSubredes, porHosts, combinado, tabla,
    numeroDeHost, ipDeHost, subredDeHost, localizarSubred,
    bitsParaSubredes, bitsParaHosts,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.IPCalc = API;
})(typeof window !== 'undefined' ? window : globalThis);
