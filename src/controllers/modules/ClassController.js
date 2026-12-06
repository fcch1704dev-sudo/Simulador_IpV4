import { hl, mute, zonesFor, boardRow, legend, summaryRow, summaryStep } from '../lessonKit.js';

const CLASS_REFERENCE = [
  mute('A  0…     1 – 127   /8'),
  mute('B  10…  128 – 191   /16'),
  mute('C  110… 192 – 223   /24'),
  mute('D  1110 224 – 239   multicast'),
  mute('E  1111 240 – 255   experimental'),
];

/** Módulo 2 · Requerimientos 3, 4 y 5: clase, tipo de dirección y máscara por defecto. */
export class ClassController {
  id = 'classes';
  name = 'Clases';
  requirements = '3, 4 y 5';
  title = 'Clase, tipo y red de una IP';
  options = [];
  examples = [
    { label: 'Banco, ejercicio 23', values: { ip: '172.16.50.25' } },
    { label: 'Banco, ejercicio 25', values: { ip: '172.32.10.50' } },
    { label: 'Banco, ejercicio 21', values: { ip: '10.25.30.45' } },
    { label: 'Banco, ejercicio 30', values: { ip: '200.100.50.25' } },
  ];
  #classifier;

  constructor(classifier) {
    this.#classifier = classifier;
  }

  fields() {
    return [{ name: 'ip', label: 'Dirección IP', placeholder: '172.16.50.25', size: 'lg', accepts: ['ip'] }];
  }

  build({ ip }) {
    const r = this.#classifier.classify(ip);
    const { letter, leadingBits, range } = r.ipClass;
    const first = r.address.firstOctet();
    const leadZones = Array.from({ length: 32 }, (_, i) => (i < leadingBits.length ? 'S' : i < 8 ? 'R' : 'N'));

    const steps = [
      {
        title: 'Clase por el primer octeto',
        why: 'La clase se reconoce por los primeros bits del primer octeto (o por su rango en decimal).',
        board: { rows: [boardRow('IP', r.address, leadZones)], legend: [{ zone: 'S', text: 'bits que definen la clase' }] },
        calc: [`Primer octeto: ${first} → ${r.firstOctetBinary}`, `Empieza con ${hl(leadingBits)} → rango ${range} → Clase ${hl(letter)}`, '', ...CLASS_REFERENCE],
        quiz: { question: '¿De qué clase es la IP?', answer: letter, hint: `Mira el primer octeto (${first}): A hasta 127, B hasta 191, C hasta 223.` },
        reveals: ['class'],
      },
      {
        title: 'Tipo de dirección',
        why: 'Las IP privadas y de uso especial están en rangos reservados; todas las demás son públicas.',
        calc: [`${r.address} ${r.type.reason}`, `Tipo: ${hl(r.type.kind)}`, '', mute('Privadas: 10.0.0.0/8 · 172.16.0.0/12 · 192.168.0.0/16'), mute('Especiales: 127/8 loopback · 169.254/16 APIPA · 0/8 · clases D y E')],
        quiz: { question: '¿Es pública, privada o de uso especial?', answer: r.type.kind, hint: 'Compara con los rangos privados: 10.x, 172.16–31.x y 192.168.x.' },
        reveals: ['type'],
      },
    ];

    if (r.defaultMask) {
      const zones = zonesFor(r.networkBits);
      steps.push({
        title: 'Máscara por defecto y red',
        why: 'Cada clase trae una máscara fija: los bits de red (R) identifican la red y los de host (H) a cada equipo.',
        board: {
          rows: [boardRow('IP', r.address, zones), boardRow('Máscara', r.defaultMask.toAddress(), zones), boardRow('Red', r.network, zones)],
          legend: legend({ R: r.networkBits, H: r.hostBits }),
        },
        calc: [`Clase ${letter} → /${r.networkBits} → ${hl(r.defaultMask)}`, `Red = IP AND máscara = ${hl(r.network)}`, mute(`${r.networkBits} bits de red · ${r.hostBits} bits de host`)],
        quiz: { question: '¿Cuál es la máscara por defecto? (escribe /n)', answer: `/${r.networkBits}`, hint: 'A → /8, B → /16, C → /24.' },
        reveals: ['mask', 'network'],
      });
    } else {
      steps.push({
        title: 'Sin máscara por defecto',
        why: `La clase ${letter} (${range}) no se usa para equipos: no tiene máscara ni red de clase.`,
        reveals: ['mask', 'network'],
      });
    }

    const zones = r.defaultMask ? zonesFor(r.networkBits) : leadZones;
    steps.push(summaryStep([
      summaryRow('Dirección', r.address.toString(), r.address, zones),
      summaryRow('Clase', `${letter} (${range})`),
      summaryRow('Tipo', r.type.kind),
      summaryRow('Máscara', r.defaultMask ? `${r.defaultMask} /${r.networkBits}` : '—'),
      summaryRow('Red', r.network ? r.network.toString() : '—', r.network ?? null, zones),
    ], 'La IP clasificada, con sus bits de red (R) y de host (H).'));

    return {
      heading: this.title,
      steps,
      results: [
        { key: 'class', label: 'Clase', value: letter },
        { key: 'type', label: 'Tipo', value: r.type.kind },
        { key: 'mask', label: 'Máscara', value: r.defaultMask ? `${r.defaultMask} /${r.networkBits}` : '—' },
        { key: 'network', label: 'Red', value: r.network ? r.network.toString() : '—' },
      ],
      chips: [`Clase ${letter}`, r.type.kind],
    };
  }
}
