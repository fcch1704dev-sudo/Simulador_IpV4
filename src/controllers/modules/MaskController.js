import { hl, mute, fmt, bin8, boardRow, legend, summaryRow, summaryStep } from '../lessonKit.js';

/** Módulo 3 · Requerimientos 6, 7 y 11–17: máscara modificada, bits R/S/H, red, broadcast y rango. */
export class MaskController {
  id = 'mask';
  name = 'Máscara y red';
  requirements = '6, 7 y 11–17';
  title = 'Red, broadcast y hosts de una IP';
  options = [];
  examples = [
    { label: 'Banco, ejercicio 51', values: { ip: '192.168.1.75', mask: '/26' } },
    { label: 'Banco, ejercicio 59', values: { ip: '150.50.45.180', mask: '/22' } },
    { label: 'Banco, ejercicio 39', values: { ip: '192.168.40.0', mask: '255.255.255.240' } },
    { label: 'Banco, ejercicio 61', values: { ip: '10.150.25.100', mask: '/10' } },
  ];
  #analysis;

  constructor(analysisService) {
    this.#analysis = analysisService;
  }

  fields() {
    return [
      { name: 'ip', label: 'Dirección IP', placeholder: '192.168.1.75', size: 'lg', accepts: ['ip'] },
      { name: 'mask', label: 'Máscara (/n o decimal)', placeholder: '/26', size: 'md', accepts: ['mask'] },
    ];
  }

  build({ ip, mask: maskText }) {
    const a = this.#analysis.analyze(ip, maskText);
    const { mask, subnet, jump, distribution: zones } = a;
    const R = a.networkBits, S = a.borrowedBits, H = a.hostBits;
    const k = jump.octet - 1;                                  // octeto donde "se corta" la máscara
    const octet = (address) => address.octets()[k];
    const bits = legend({ R, S, H });

    const steps = [
      {
        title: 'IP en binario',
        why: 'Las operaciones de red se hacen bit a bit; primero cada octeto se escribe en 8 bits.',
        board: { rows: [boardRow('IP', a.address, zones)], legend: bits },
        calc: a.address.octets().map((o, i) => (i === k ? `${String(o).padStart(3)} → ${hl(bin8(o))}` : mute(`${String(o).padStart(3)} → ${bin8(o)}`))),
        quiz: { question: `¿Cómo se escribe ${octet(a.address)} en binario (8 bits)?`, answer: bin8(octet(a.address)), hint: 'Resta 128, 64, 32, 16, 8, 4, 2, 1: pon 1 donde cabe.' },
        reveals: [],
      },
      {
        title: `Máscara /${mask.prefix}`,
        why: `/${mask.prefix} son ${mask.prefix} unos seguidos de ${H} ceros. Los unos marcan la parte de red.`,
        board: { rows: [boardRow('IP', a.address, zones), boardRow('Máscara', mask.toAddress(), zones)], legend: bits },
        calc: [
          `${mask.toBinary()} = ${hl(mask)}`,
          `Clase ${a.classification.ipClass.letter}: ${R} bits de red (R) + ${S} prestados (S) + ${H} de host (H)`,
          `Subredes = 2^${S} = ${hl(fmt(a.subnets))}`,
          `Salto = 256 − ${jump.value} = ${hl(jump.size)}  ${mute(`(octeto ${jump.octet})`)}`,
        ],
        quiz: { question: `¿Cuánto vale el octeto ${jump.octet} de la máscara /${mask.prefix}?`, answer: String(jump.value), hint: 'Suma los valores de los bits en 1 de ese octeto: 128, 64, 32…' },
        reveals: ['mask', 'bits', 'subnets', 'jump'],
      },
      {
        title: 'AND → red',
        why: 'El AND conserva los bits de red y apaga los de host: da la red a la que pertenece la IP.',
        board: { rows: [boardRow('IP', a.address, zones), boardRow('Máscara', mask.toAddress(), zones), boardRow('Red', subnet.network, zones)], legend: bits },
        calc: [
          `${bin8(octet(a.address))} AND ${bin8(jump.value)} = ${hl(bin8(octet(subnet.network)))} → ${octet(subnet.network)}`,
          `Red: ${hl(subnet.network)}`,
          mute(`Es la subred N.° ${fmt(subnet.ordinal)} (índice ${fmt(subnet.index)}) de ${a.classification.network}`),
        ],
        quiz: { question: `${octet(a.address)} AND ${jump.value} = ?`, answer: String(octet(subnet.network)), hint: 'Solo sobreviven los bits que están en 1 en ambos números.' },
        reveals: ['network', 'subnet'],
      },
      {
        title: 'OR → broadcast',
        why: 'La wildcard es la máscara invertida; el OR enciende todos los bits de host: es la última dirección de la subred.',
        board: { rows: [boardRow('Red', subnet.network, zones), boardRow('Wildcard', a.wildcard, zones), boardRow('Broadcast', subnet.broadcast, zones)], legend: bits },
        calc: [
          `Wildcard = ${hl(a.wildcard)}  ${mute('(máscara invertida)')}`,
          `${bin8(octet(subnet.network))} OR ${bin8(octet(a.wildcard))} = ${hl(bin8(octet(subnet.broadcast)))} → ${octet(subnet.broadcast)}`,
          ...(jump.octet < 4 ? [mute('Los octetos siguientes quedan en 255')] : []),
          `Broadcast: ${hl(subnet.broadcast)}`,
        ],
        quiz: { question: `${octet(subnet.network)} OR ${octet(a.wildcard)} = ?`, answer: String(octet(subnet.broadcast)), hint: 'El OR pone en 1 cualquier bit que esté en 1 en alguno de los dos.' },
        reveals: ['broadcast'],
      },
      {
        title: 'Rango y hosts',
        why: 'La red y el broadcast no se asignan a equipos; lo utilizable queda entre ambos.',
        calc: [
          `Primera = red + 1       = ${hl(subnet.firstHost)}`,
          `Última  = broadcast − 1 = ${hl(subnet.lastHost)}`,
          `Hosts   = 2^${H} − 2 = ${hl(fmt(a.usableHosts))}`,
          `N.° de host = IP − red = ${hl(fmt(a.hostNumber))}  ${mute(`(posición de ${a.address} dentro de su subred)`)}`,
          ...(a.isNetworkAddress ? [mute('Ojo: la IP ingresada es la dirección de red; no se asigna a un equipo.')] : []),
          ...(a.isBroadcastAddress ? [mute('Ojo: la IP ingresada es el broadcast; no se asigna a un equipo.')] : []),
        ],
        quiz: { question: `¿Cuántos hosts utilizables hay con ${H} bits de host?`, answer: String(a.usableHosts), hint: `2^${H} direcciones, menos la red y el broadcast.` },
        reveals: ['range', 'hosts', 'hostNumber'],
      },
      summaryStep([
        summaryRow('Dirección', a.address.toString(), a.address, zones),
        summaryRow('Máscara', `${mask} /${mask.prefix}`, mask.toAddress(), zones),
        summaryRow('Wildcard', a.wildcard.toString(), a.wildcard, zones),
        summaryRow('Red', subnet.network.toString(), subnet.network, zones),
        summaryRow('Primera', subnet.firstHost.toString(), subnet.firstHost, zones),
        summaryRow('Última', subnet.lastHost.toString(), subnet.lastHost, zones),
        summaryRow('Broadcast', subnet.broadcast.toString(), subnet.broadcast, zones),
        summaryRow('Hosts', fmt(a.usableHosts)),
        summaryRow('N.° de host', fmt(a.hostNumber)),
        summaryRow('Subred', `N.° ${fmt(subnet.ordinal)} de ${fmt(a.subnets)} · salto ${jump.size}`),
      ]),
    ];

    return {
      heading: this.title,
      steps,
      results: [
        { key: 'mask', label: 'Máscara', value: `${mask} /${mask.prefix}` },
        { key: 'bits', label: 'Bits R · S · H', value: `${R} · ${S} · ${H}` },
        { key: 'subnets', label: 'Subredes', value: fmt(a.subnets) },
        { key: 'jump', label: 'Salto', value: `${jump.size} (octeto ${jump.octet})` },
        { key: 'network', label: 'Red', value: subnet.network.toString() },
        { key: 'subnet', label: 'Subred N.°', value: fmt(subnet.ordinal) },
        { key: 'broadcast', label: 'Broadcast', value: subnet.broadcast.toString() },
        { key: 'range', label: 'Rango', value: `${subnet.firstHost} – ${subnet.lastHost}` },
        { key: 'hosts', label: 'Hosts', value: fmt(a.usableHosts) },
        { key: 'hostNumber', label: 'N.° de host', value: fmt(a.hostNumber) },
      ],
      chips: [`Clase ${a.classification.ipClass.letter}`, a.classification.type.kind],
    };
  }
}
