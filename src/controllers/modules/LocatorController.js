import { hl, mute, fmt, zonesFor, boardRow, legend, summaryRow, divisionLines, summaryStep } from '../lessonKit.js';

/** Módulo 5 · Requerimientos 18–21: número de host, IP de un host, subred de un host y subred N. */
export class LocatorController {
  id = 'locator';
  name = 'Localizar';
  requirements = '18 a 21';
  title = 'Localizar hosts y subredes';
  options = [
    { id: 'hostNumber', label: 'N.° de host' },
    { id: 'ipFromHost', label: 'IP de un host' },
    { id: 'subnetOfHost', label: 'Subred de un host' },
    { id: 'locateSubnet', label: 'Subred N' },
  ];
  examples = {
    hostNumber: [{ label: 'Documento, ejemplo 1', values: { ip: '172.16.48.101', mask: '/16' } }, { label: 'Banco, ejercicio 51', values: { ip: '192.168.1.75', mask: '/26' } }],
    ipFromHost: [{ label: 'Documento, ejemplo 2', values: { network: '10.0.0.0', mask: '/8', number: '330108' } }, { label: 'Host 11 de .64/26', values: { network: '192.168.1.64', mask: '/26', number: '11' } }],
    subnetOfHost: [{ label: 'Documento, ejemplo 3', values: { ip: '172.16.81.22', mask: '/20' } }, { label: 'Banco, ejercicio 51', values: { ip: '192.168.1.75', mask: '/26' } }],
    locateSubnet: [{ label: 'Documento, ejemplo 4', values: { network: '192.168.0.0', mask: '/29', number: '15' } }, { label: 'Subred 6 de 172.16.0.0/20', values: { network: '172.16.0.0', mask: '/20', number: '6' } }],
  };
  #locator;

  constructor(hostLocatorService) {
    this.#locator = hostLocatorService;
  }

  fields(option) {
    const ip = { name: 'ip', label: 'IP del host', placeholder: '172.16.48.101', size: 'lg', accepts: ['ip'] };
    const network = { name: 'network', label: 'Red', placeholder: '10.0.0.0', size: 'lg', accepts: ['ip'] };
    const mask = { name: 'mask', label: 'Máscara', placeholder: '/16', size: 'sm', accepts: ['mask'] };
    const number = (label) => ({ name: 'number', label, placeholder: '15', size: 'md', accepts: ['count'] });
    return {
      hostNumber: [ip, mask],
      ipFromHost: [network, mask, number('N.° de host')],
      subnetOfHost: [ip, mask],
      locateSubnet: [network, mask, number('N.° de subred')],
    }[option];
  }

  build(values, option) {
    const builders = {
      hostNumber: () => this.#hostNumber(this.#locator.hostNumber(values.ip, values.mask)),
      ipFromHost: () => this.#ipFromHost(this.#locator.ipFromHostNumber(values.network, values.mask, values.number)),
      subnetOfHost: () => this.#subnetOfHost(this.#locator.subnetOfHost(values.ip, values.mask)),
      locateSubnet: () => this.#locateSubnet(this.#locator.locateSubnet(values.network, values.mask, values.number)),
    };
    return builders[option]();
  }

  #hostNumber(r) {
    const p = r.mask.prefix;
    const zones = zonesFor(p);
    return {
      heading: 'Número de host a partir de su IP',
      steps: [
        {
          title: 'Separar red y host',
          why: 'La máscara indica dónde termina la red; lo que queda a la derecha identifica al host.',
          board: { rows: [boardRow('IP', r.address, zones)], legend: legend({ R: p, H: r.mask.hostBits }) },
          calc: [`/${p}: ${p} bits de red y ${r.mask.hostBits} bits de host`, `Porción de host: ${hl(r.hostPortion)}`],
          quiz: { question: `¿Cuántos bits de host deja la máscara /${p}?`, answer: String(r.mask.hostBits), hint: '32 menos el prefijo.' },
          reveals: ['portion'],
        },
        {
          title: 'Valores posicionales',
          why: 'Cada bit en 1 vale 2 elevado a (su posición − 1), contando desde la derecha.',
          calc: [...r.values.map((v) => mute(`bit en la posición ${String(v.position).padStart(2)} → 2^${v.position - 1} = ${fmt(v.value)}`)),
            `Suma = ${r.values.map((v) => fmt(v.value)).join(' + ')} = ${hl(fmt(r.number))}`],
          quiz: { question: '¿Qué número de host es?', answer: String(r.number), hint: 'Suma los valores de los bits en 1 de la porción de host.' },
          reveals: ['number'],
        },
        summaryStep([
          summaryRow('IP', r.address.toString(), r.address, zones),
          summaryRow('Red', `${r.network} /${p}`),
          summaryRow('Porción host', r.hostPortion),
          summaryRow('N.° de host', fmt(r.number)),
        ], 'La IP, su red y su número de host.'),
      ],
      results: [
        { key: 'portion', label: 'Porción de host', value: r.hostPortion },
        { key: 'number', label: 'N.° de host', value: fmt(r.number) },
      ],
      chips: [`/${p}`, `Red ${r.network}`],
    };
  }

  #ipFromHost(r) {
    const p = r.mask.prefix;
    const zones = zonesFor(p);
    return {
      heading: 'IP a partir del número de host',
      steps: [
        {
          title: `${fmt(r.number)} en binario`,
          why: 'Se divide entre 2 una y otra vez; los restos de abajo hacia arriba forman el binario.',
          calc: [...divisionLines(r.divisions), `Binario: ${hl(r.binary)}`],
          quiz: { question: `¿Cómo se escribe ${r.number} en binario?`, answer: r.binary, hint: 'Divisiones sucesivas entre 2: los restos, de abajo hacia arriba.' },
          reveals: ['binary'],
        },
        {
          title: `Completar a ${r.mask.hostBits} bits`,
          why: `La porción de host de /${p} tiene ${r.mask.hostBits} bits: se completa con ceros a la izquierda.`,
          calc: [`${r.binary} → ${r.padding} ceros a la izquierda → ${hl(r.hostPortion)}`],
          quiz: { question: '¿Cuántos ceros hay que agregar a la izquierda?', answer: String(r.padding), hint: `${r.mask.hostBits} bits menos los ${r.binary.length} del número.` },
          reveals: ['portion'],
        },
        {
          title: 'Unir con la red',
          why: 'La porción de red se mantiene y la de host se reemplaza por el número en binario.',
          board: { rows: [boardRow('Red', r.network, zones), boardRow('IP', r.address, zones)], legend: legend({ R: p, H: r.mask.hostBits }) },
          calc: [`Red ${r.network} + host ${fmt(r.number)} = ${hl(r.address)}`],
          quiz: { question: '¿Cuál es la IP del host?', answer: r.address.toString(), hint: 'Escribe los 32 bits (red + host) y pásalos a decimal por octetos.' },
          reveals: ['address'],
        },
        summaryStep([
          summaryRow('Red', `${r.network} /${p}`, r.network, zones),
          summaryRow('N.° de host', fmt(r.number)),
          summaryRow('Porción host', r.hostPortion),
          summaryRow('IP', r.address.toString(), r.address, zones),
        ], 'El número de host convertido en su IP.'),
      ],
      results: [
        { key: 'binary', label: 'Binario', value: r.binary },
        { key: 'portion', label: 'Porción de host', value: r.hostPortion },
        { key: 'address', label: 'IP del host', value: r.address.toString() },
      ],
      chips: [`/${p}`, `Red ${r.network}`],
    };
  }

  #subnetOfHost(r) {
    const cp = r.classification.defaultMask.prefix;
    const zones = zonesFor(cp, r.mask.prefix);
    const bits = legend({ R: cp, S: r.borrowedBits, H: r.mask.hostBits });
    return {
      heading: 'Subred a la que pertenece un host',
      steps: [
        {
          title: 'Bits R · S · H',
          why: 'Entre la máscara de la clase y la máscara dada están los bits de subred (S).',
          board: { rows: [boardRow('IP', r.address, zones)], legend: bits },
          calc: [`Clase ${r.classification.ipClass.letter} (/${cp}) y máscara /${r.mask.prefix} → ${r.borrowedBits} bits de subred`, `Bits de subred: ${hl(r.subnetBits)}`],
          quiz: { question: '¿Cuáles son los bits de subred?', answer: r.subnetBits, hint: `Son los bits ${cp + 1} a ${r.mask.prefix} de la IP.` },
          reveals: ['subnetBits'],
        },
        {
          title: 'Valor de los bits de subred',
          why: 'Los bits de subred en decimal dan el índice (desde 0); el número de subred es índice + 1.',
          calc: [
            ...r.values.map((v) => mute(`bit en la posición ${v.position} → ${fmt(v.value)}`)),
            `Índice = ${r.values.map((v) => fmt(v.value)).join(' + ') || '0'} = ${hl(fmt(r.index))}`,
            `Subred N.° = ${fmt(r.index)} + 1 = ${hl(fmt(r.ordinal))}`,
          ],
          quiz: { question: '¿En qué subred (N.°) está el host?', answer: String(r.ordinal), hint: 'Pasa los bits de subred a decimal y súmale 1.' },
          reveals: ['ordinal'],
        },
        {
          title: 'Red y broadcast de esa subred',
          why: 'Con la máscara se obtienen la red (AND) y el broadcast (host en unos) de la subred encontrada.',
          board: { rows: [boardRow('IP', r.address, zones), boardRow('Red', r.subnet.network, zones), boardRow('Broadcast', r.subnet.broadcast, zones)], legend: bits },
          calc: [`Red = ${hl(r.subnet.network)}`, `Broadcast = ${hl(r.subnet.broadcast)}`],
          quiz: { question: '¿Cuál es la red de esa subred?', answer: r.subnet.network.toString(), hint: 'IP AND máscara.' },
          reveals: ['range'],
        },
        summaryStep([
          summaryRow('IP', r.address.toString(), r.address, zones),
          summaryRow('Bits de subred', r.subnetBits),
          summaryRow('Subred', `N.° ${fmt(r.ordinal)} (índice ${fmt(r.index)})`),
          summaryRow('Red', r.subnet.network.toString(), r.subnet.network, zones),
          summaryRow('Broadcast', r.subnet.broadcast.toString(), r.subnet.broadcast, zones),
        ]),
      ],
      results: [
        { key: 'subnetBits', label: 'Bits de subred', value: r.subnetBits },
        { key: 'ordinal', label: 'Subred N.°', value: fmt(r.ordinal) },
        { key: 'range', label: 'Red', value: r.subnet.network.toString() },
        { key: 'range', label: 'Broadcast', value: r.subnet.broadcast.toString() },
      ],
      chips: [`Clase ${r.classification.ipClass.letter}`, `/${r.mask.prefix}`],
    };
  }

  #locateSubnet(r) {
    const cp = r.classification.defaultMask.prefix;
    const zones = zonesFor(cp, r.mask.prefix);
    const bits = legend({ R: cp, S: r.borrowedBits, H: r.mask.hostBits });
    return {
      heading: 'Red y broadcast de la subred N',
      steps: [
        {
          title: 'Índice de la subred',
          why: 'Las subredes se numeran desde 1, pero los bits cuentan desde 0.',
          calc: [`Índice = ${fmt(r.ordinal)} − 1 = ${hl(fmt(r.index))}`],
          quiz: { question: `¿Qué índice tiene la subred ${r.ordinal}?`, answer: String(r.index), hint: 'Resta 1 al número de subred.' },
          reveals: ['index'],
        },
        {
          title: `Índice en ${r.borrowedBits} bits`,
          why: `El índice se escribe en binario dentro de los ${r.borrowedBits} bits de subred.`,
          calc: [...divisionLines(r.divisions), `${fmt(r.index)} → ${hl(r.subnetBits)}  ${mute(`(${r.borrowedBits} bits)`)}`],
          quiz: { question: `¿Cómo queda ${r.index} en ${r.borrowedBits} bits?`, answer: r.subnetBits, hint: 'Pásalo a binario y completa con ceros a la izquierda.' },
          reveals: ['subnetBits'],
        },
        {
          title: 'Colocar en los bits de subred',
          why: 'Se escriben esos bits en la parte S de la red original: host en ceros da la red; host en unos, el broadcast.',
          board: { rows: [boardRow('Red original', r.classification.network, zones), boardRow('Red', r.subnet.network, zones), boardRow('Broadcast', r.subnet.broadcast, zones)], legend: bits },
          calc: [`Red = ${hl(r.subnet.network)}`, `Broadcast = ${hl(r.subnet.broadcast)}`, mute(`Rango: ${r.subnet.firstHost} – ${r.subnet.lastHost}`)],
          quiz: { question: `¿Cuál es la red de la subred ${r.ordinal}?`, answer: r.subnet.network.toString(), hint: `Red original + ${fmt(r.index)} × ${fmt(r.mask.blockSize)} direcciones.` },
          reveals: ['range'],
        },
        summaryStep([
          summaryRow('Red original', `${r.classification.network} /${cp}`),
          summaryRow('Subred', `N.° ${fmt(r.ordinal)} (índice ${fmt(r.index)} = ${r.subnetBits})`),
          summaryRow('Red', r.subnet.network.toString(), r.subnet.network, zones),
          summaryRow('Primera', r.subnet.firstHost.toString()),
          summaryRow('Última', r.subnet.lastHost.toString()),
          summaryRow('Broadcast', r.subnet.broadcast.toString(), r.subnet.broadcast, zones),
        ]),
      ],
      results: [
        { key: 'index', label: 'Índice', value: fmt(r.index) },
        { key: 'subnetBits', label: 'Bits de subred', value: r.subnetBits },
        { key: 'range', label: 'Red', value: r.subnet.network.toString() },
        { key: 'range', label: 'Broadcast', value: r.subnet.broadcast.toString() },
      ],
      chips: [`Clase ${r.classification.ipClass.letter}`, `/${r.mask.prefix}`],
    };
  }
}
