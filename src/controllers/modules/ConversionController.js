import { hl, mute, NEUTRAL, boardRow, summaryRow, divisionLines, summaryStep } from '../lessonKit.js';

const POSITIONS = [128, 64, 32, 16, 8, 4, 2, 1];

/** Módulo 1 · Requerimientos 1 y 2: decimal ↔ binario con su procedimiento. */
export class ConversionController {
  id = 'conversion';
  name = 'Conversión';
  requirements = '1 y 2';
  title = 'Decimal y binario';
  options = [];
  examples = [
    { label: 'Banco, ejercicio 1', values: { value: '192.168.1.10' } },
    { label: 'Banco, ejercicio 11', values: { value: '11000000.10101000.00000001.00010100' } },
    { label: 'Banco, ejercicio 3', values: { value: '172.16.25.130' } },
    { label: 'Banco, ejercicio 15', values: { value: '10010110.00110010.01100100.11001000' } },
  ];
  #service;

  constructor(conversionService) {
    this.#service = conversionService;
  }

  fields() {
    return [{ name: 'value', label: 'IP en decimal o en binario', placeholder: '192.168.1.10', size: 'xl', accepts: ['ip', 'binary'] }];
  }

  build({ value }) {
    const r = this.#service.convert(value);
    return r.direction === 'decimalToBinary' ? this.#toBinary(r) : this.#toDecimal(r);
  }

  #toBinary(r) {
    const steps = r.octets.map((o, i) => ({
      title: `Octeto ${i + 1}: ${o.decimal}`,
      why: i === 0
        ? 'Se divide entre 2 una y otra vez; los restos, leídos de abajo hacia arriba, forman el binario.'
        : 'El mismo procedimiento con el siguiente octeto. Siempre se completan 8 bits.',
      board: { rows: [boardRow('IP', r.address, currentOctet(i), hiddenAfter(i))], legend: [{ zone: 'S', text: 'octeto en conversión' }] },
      calc: [
        ...divisionLines(o.divisions),
        `Restos de abajo hacia arriba → ${hl(o.binary)}${o.divisions.length < 8 ? mute('  (se completa con ceros a la izquierda)') : ''}`,
        mute(`Comprobación: ${o.positionalSum.join(' + ') || '0'} = ${o.decimal}`),
      ],
      quiz: { question: `¿Cómo se escribe ${o.decimal} en binario (8 bits)?`, answer: o.binary, hint: 'Resta de izquierda a derecha 128, 64, 32, 16, 8, 4, 2, 1: pon 1 donde cabe.' },
      reveals: [`o${i}`],
    }));
    steps.push(summaryStep([
      summaryRow('Decimal', r.decimal),
      summaryRow('Binario', r.binary, r.address, NEUTRAL),
      ...r.octets.map((o, i) => summaryRow(`Octeto ${i + 1}`, `${o.decimal} → ${o.binary}`)),
    ], 'La IP completa en ambos sistemas.'));
    steps.at(-1).reveals = ['full'];

    return this.#lesson(steps, r, 'binario', (o) => o.binary, r.binary);
  }

  #toDecimal(r) {
    const steps = r.octets.map((o, i) => ({
      title: `Octeto ${i + 1}: ${o.binary}`,
      why: 'Cada bit en 1 vale según su posición: 128, 64, 32, 16, 8, 4, 2, 1. Se suman esos valores.',
      board: { rows: [boardRow('IP', r.address, currentOctet(i), hiddenAfter(i))], legend: [{ zone: 'S', text: 'octeto en conversión' }] },
      calc: [
        mute(`Valor   ${POSITIONS.map((p) => String(p).padStart(4)).join('')}`),
        `Bit     ${[...o.binary].map((b) => String(b).padStart(4)).join('')}`,
        `Suma: ${o.positionalSum.join(' + ') || '0'} = ${hl(o.decimal)}`,
      ],
      quiz: { question: `¿Cuánto vale ${o.binary} en decimal?`, answer: String(o.decimal), hint: 'Suma solo los valores de las posiciones que tienen 1.' },
      reveals: [`o${i}`],
    }));
    steps.push(summaryStep([
      summaryRow('Binario', r.binary, r.address, NEUTRAL),
      summaryRow('Decimal', r.decimal),
    ], 'La IP completa en ambos sistemas.'));
    steps.at(-1).reveals = ['full'];

    return this.#lesson(steps, r, 'decimal', (o) => String(o.decimal), r.decimal);
  }

  #lesson(steps, r, target, octetValue, full) {
    return {
      heading: target === 'binario' ? 'De decimal a binario' : 'De binario a decimal',
      steps,
      results: [
        ...r.octets.map((o, i) => ({ key: `o${i}`, label: `Octeto ${i + 1}`, value: octetValue(o) })),
        { key: 'full', label: target === 'binario' ? 'Binario' : 'Decimal', value: full },
      ],
      chips: [target === 'binario' ? 'Divisiones sucesivas' : 'Valores posicionales'],
    };
  }
}

function currentOctet(i) {
  return Array.from({ length: 32 }, (_, bit) => (Math.floor(bit / 8) === i ? 'S' : 'N'));
}

function hiddenAfter(i) {
  return [1, 2, 3, 4].filter((octet) => octet > i + 1);
}
