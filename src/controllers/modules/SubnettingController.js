import { hl, mute, fmt, zonesFor, boardRow, legend, summaryRow, attemptLines, summaryStep } from '../lessonKit.js';

/** Módulo 4 · Requerimientos 8, 9, 10 y 22: subnetting FLSM y tabla de direcciones. */
export class SubnettingController {
  id = 'subnetting';
  name = 'Subnetting';
  requirements = '8, 9, 10 y 22';
  title = 'Subnetting FLSM';
  options = [
    { id: 'subnets', label: 'Por subredes' },
    { id: 'hosts', label: 'Por hosts' },
    { id: 'combined', label: 'Combinado' },
  ];
  examples = {
    subnets: [
      { label: 'Banco, ejercicio 69', values: { network: '192.168.30.0', subnets: '12' } },
      { label: 'Banco, ejercicio 74', values: { network: '150.100.0.0', subnets: '60' } },
      { label: 'Banco, ejercicio 78', values: { network: '30.0.0.0', subnets: '100' } },
    ],
    hosts: [
      { label: 'Banco, ejercicio 81', values: { network: '192.168.10.0', hosts: '14' } },
      { label: 'Banco, ejercicio 86', values: { network: '172.20.0.0', hosts: '500' } },
      { label: 'Banco, ejercicio 89', values: { network: '20.0.0.0', hosts: '5000' } },
    ],
    combined: [
      { label: 'Banco, ejercicio 91', values: { network: '192.168.10.0', subnets: '6', hosts: '25' } },
      { label: 'Banco, ejercicio 94 (no viable)', values: { network: '192.168.40.0', subnets: '10', hosts: '25' } },
      { label: 'Banco, ejercicio 100 (no viable)', values: { network: '172.30.0.0', subnets: '100', hosts: '1000' } },
    ],
  };
  #factory;

  constructor(strategyFactory) {
    this.#factory = strategyFactory;
  }

  fields(option) {
    const network = { name: 'network', label: 'Red', placeholder: '192.168.10.0', size: 'lg', accepts: ['ip'] };
    const subnets = { name: 'subnets', label: 'Subredes', placeholder: '6', size: 'sm', accepts: ['count'] };
    const hosts = { name: 'hosts', label: 'Hosts por subred', placeholder: '25', size: 'sm', accepts: ['count'] };
    return { subnets: [network, subnets], hosts: [network, hosts], combined: [network, subnets, hosts] }[option];
  }

  build(values, option) {
    const r = this.#factory.create(option).calculate(values.network, { subnets: values.subnets, hosts: values.hosts });
    if (option === 'subnets') return this.#bySubnets(r);
    if (option === 'hosts') return this.#byHosts(r);
    return r.viable ? this.#combinedViable(r) : this.#combinedRejected(r);
  }

  #bySubnets(r) {
    const s = r.borrowedBits;
    return this.#lesson(r, [
      classStep(r.classification),
      {
        title: 'Bits a prestar',
        why: `Se busca el menor s que cumpla 2^s ≥ ${fmt(r.required)} subredes.`,
        calc: [...attemptLines(r.attempts, { target: r.required }), `s = ${hl(s)} bits prestados`, mute(`Sobran ${fmt(r.spareSubnets)} subredes`)],
        quiz: { question: `¿Cuántos bits hay que prestar para ${fmt(r.required)} subredes?`, answer: String(s), hint: 'Prueba 2¹, 2², 2³… hasta igualar o superar la cantidad pedida.' },
        reveals: ['borrowed'],
      },
      maskStep(r),
      tableStep(r),
    ], [{ key: 'borrowed', label: 'Subredes sobrantes', value: fmt(r.spareSubnets) }]);
  }

  #byHosts(r) {
    const h = r.hostBits;
    return this.#lesson(r, [
      classStep(r.classification),
      {
        title: 'Bits de host',
        why: `Se busca el menor h que cumpla 2^h − 2 ≥ ${fmt(r.required)} hosts (se restan la red y el broadcast).`,
        calc: [
          ...attemptLines(r.attempts, { minusTwo: true, target: r.required }),
          `h = ${hl(h)} bits de host`,
          `Bits prestados = ${r.classification.hostBits} − ${h} = ${hl(r.borrowedBits)}`,
        ],
        quiz: { question: `¿Cuántos bits de host necesitas para ${fmt(r.required)} hosts?`, answer: String(h), hint: 'Prueba 2^h − 2 con h = 2, 3, 4… hasta que alcance.' },
        reveals: ['borrowed'],
      },
      maskStep(r),
      tableStep(r),
    ], [{ key: 'borrowed', label: 'IP sobrantes por subred', value: fmt(r.spareAddresses) }]);
  }

  #combinedViable(r) {
    return this.#lesson(r, [
      classStep(r.classification),
      ...combinedBitSteps(r),
      viabilityStep(r),
      maskStep(r),
      tableStep(r, 'Se listan las subredes pedidas, una tras otra, sumando el salto.'),
    ], [{ key: 'viable', label: 'Viable', value: 'Sí' }]);
  }

  #combinedRejected(r) {
    const { keepingSubnets: ks, keepingHosts: kh } = r.proof;
    const p = r.proposal;
    const steps = [
      classStep(r.classification),
      ...combinedBitSteps(r),
      viabilityStep(r),
      {
        title: 'Demostración',
        why: 'Se prueba que ninguna de las dos prioridades cumple ambos requisitos con esta red.',
        calc: [
          `Si se prestan ${r.subnetBits} bits para subredes → quedan ${ks.hostBits} de host`,
          `   2^${ks.hostBits} − 2 = ${fmt(ks.hosts)} hosts < ${fmt(r.requiredHosts)}  ${hl('✗')}`,
          `Si se reservan ${r.hostBitsNeeded} bits para hosts → quedan ${kh.subnetBits} de subred`,
          `   2^${kh.subnetBits} = ${fmt(kh.subnets)} subredes < ${fmt(r.requiredSubnets)}  ${hl('✗')}`,
          mute('Sin VLSM, esta red no puede cumplir ambos requisitos.'),
        ],
        reveals: ['proof'],
      },
    ];
    const results = [
      { key: 'viable', label: 'Viable', value: 'No' },
      { key: 'proposal', label: 'Red propuesta', value: p ? `${p.network} /${p.classification.defaultMask.prefix}` : 'Ninguna' },
    ];

    if (!p) {
      steps.push({ title: 'Sin propuesta', why: 'Ni la red privada 10.0.0.0 (24 bits de host) alcanza: haría falta VLSM u otro diseño.', reveals: ['proposal'] });
      steps.push(summaryStep([summaryRow('Red', r.classification.network.toString()), summaryRow('Bits necesarios', `${r.neededBits} > ${r.availableBits}`), summaryRow('Viable', 'No')]));
      return { heading: this.title, steps, results, chips: [`Clase ${r.classification.ipClass.letter}`, 'No viable'] };
    }

    steps.push({
      title: `Propuesta: ${p.network}`,
      why: `Se usa la red privada ${p.network} (clase ${p.classification.ipClass.letter}), que tiene ${p.availableBits} bits de host: ahí sí caben los ${r.neededBits} bits.`,
      board: { rows: [boardRow('Red', p.network, p.distribution), boardRow('Máscara', p.mask.toAddress(), p.distribution)], legend: legend({ R: p.networkBits, S: p.borrowedBits, H: p.hostBits }) },
      calc: maskCalc(p),
      reveals: ['proposal', 'mask', 'jump', 'perSubnet'],
    });
    steps.push(tableStep(p, `Tabla con la red propuesta ${p.network}.`));
    steps.push(summaryStep(summaryRows(p)));
    return {
      heading: this.title,
      steps,
      results: [...results, ...planResults(p).filter((x) => x.key !== 'class')],
      chips: [`Clase ${r.classification.ipClass.letter}`, 'No viable', `Propuesta ${p.network}`],
    };
  }

  #lesson(r, steps, extraResults) {
    steps.push(summaryStep(summaryRows(r)));
    return {
      heading: this.title,
      steps,
      results: [...planResults(r), ...extraResults],   // key = paso que revela el dato en el riel
      chips: [`Clase ${r.classification.ipClass.letter}`, r.classification.type.kind],
    };
  }
}

function classStep(classification) {
  const cp = classification.defaultMask.prefix;
  const zones = zonesFor(cp);
  return {
    title: 'Clase y bits disponibles',
    why: 'El subnetting parte de la máscara de la clase: solo se pueden prestar bits de la parte de host.',
    board: { rows: [boardRow('Red', classification.network, zones)], legend: legend({ R: cp, H: classification.hostBits }) },
    calc: [`${classification.network} → clase ${classification.ipClass.letter} → máscara /${cp}`, `Bits de host disponibles = 32 − ${cp} = ${hl(classification.hostBits)}`],
    quiz: { question: `¿Cuántos bits de host tiene una red clase ${classification.ipClass.letter}?`, answer: String(classification.hostBits), hint: `32 menos la máscara de la clase (/${cp}).` },
    reveals: ['class'],
  };
}

function combinedBitSteps(r) {
  return [
    {
      title: 'Bits para subredes',
      why: `Menor s con 2^s ≥ ${fmt(r.requiredSubnets)} subredes.`,
      calc: [...attemptLines(r.subnetAttempts, { target: r.requiredSubnets }), `s = ${hl(r.subnetBits)}`],
      quiz: { question: `¿Cuántos bits de subred necesitas para ${fmt(r.requiredSubnets)} subredes?`, answer: String(r.subnetBits), hint: 'Prueba 2¹, 2², 2³…' },
      reveals: ['borrowed'],
    },
    {
      title: 'Bits para hosts',
      why: `Menor h con 2^h − 2 ≥ ${fmt(r.requiredHosts)} hosts.`,
      calc: [...attemptLines(r.hostAttempts, { minusTwo: true, target: r.requiredHosts }), `h = ${hl(r.hostBitsNeeded)}`],
      quiz: { question: `¿Cuántos bits de host necesitas para ${fmt(r.requiredHosts)} hosts?`, answer: String(r.hostBitsNeeded), hint: 'Prueba 2^h − 2 con h = 2, 3, 4…' },
      reveals: [],
    },
  ];
}

function viabilityStep(r) {
  const verdict = r.viable ? `${r.neededBits} ≤ ${r.availableBits} → ${hl('Sí alcanza')}` : `${r.neededBits} > ${r.availableBits} → ${hl('No alcanza')}`;
  return {
    title: 'Viabilidad',
    why: 'Los bits de subred y de host deben caber juntos en la parte de host de la clase.',
    calc: [`s + h = ${r.subnetBits} + ${r.hostBitsNeeded} = ${r.neededBits}`, `Disponibles: ${r.availableBits}`, verdict],
    quiz: { question: '¿Alcanzan los bits? (sí / no)', answer: r.viable ? 'si' : 'no', hint: 'Compara s + h con los bits de host de la clase.' },
    reveals: ['viable'],
  };
}

function maskCalc(plan) {
  const cp = plan.networkBits;
  return [
    `/${cp} + ${plan.borrowedBits} = /${plan.mask.prefix} → ${hl(plan.mask)}`,
    `Salto = 256 − ${plan.jump.value} = ${hl(plan.jump.size)}  ${mute(`(octeto ${plan.jump.octet})`)}`,
    `Hosts por subred = 2^${plan.hostBits} − 2 = ${hl(fmt(plan.usableHosts))}`,
    `Subredes = 2^${plan.borrowedBits} = ${hl(fmt(plan.subnets))}`,
  ];
}

function maskStep(plan) {
  return {
    title: 'Nueva máscara',
    why: 'Los bits prestados (S) se suman a la máscara de la clase; el salto dice cada cuánto empieza una subred.',
    board: {
      rows: [boardRow('Red', plan.network, plan.distribution), boardRow('Máscara', plan.mask.toAddress(), plan.distribution)],
      legend: legend({ R: plan.networkBits, S: plan.borrowedBits, H: plan.hostBits }),
    },
    calc: maskCalc(plan),
    quiz: { question: '¿Cuál es el salto entre subredes?', answer: String(plan.jump.size), hint: `256 menos el octeto ${plan.jump.octet} de la máscara.` },
    reveals: ['mask', 'jump', 'perSubnet'],
  };
}

function tableStep(plan, why = 'Cada subred empieza donde termina la anterior: se suma el salto en el octeto donde termina la máscara.') {
  const [first, second] = plan.table.firstRows(2);
  return {
    title: 'Tabla de direcciones',
    why,
    table: plan.table,
    calc: [
      `1.ª subred: ${first.network} … broadcast ${first.broadcast}`,
      ...(second ? [`2.ª subred: ${first.network} + salto ${plan.jump.size} = ${hl(second.network)}`] : []),
    ],
    quiz: second ? { question: '¿Cuál es la red de la subred 2?', answer: second.network.toString(), hint: `Suma el salto (${plan.jump.size}) en el octeto ${plan.jump.octet} de la primera red.` } : undefined,
    reveals: ['table'],
  };
}

function planResults(plan) {
  return [
    { key: 'class', label: 'Clase', value: `${plan.classification.ipClass.letter} · /${plan.networkBits}` },
    { key: 'borrowed', label: 'Bits prestados', value: String(plan.borrowedBits) },
    { key: 'mask', label: 'Máscara', value: `${plan.mask} /${plan.mask.prefix}` },
    { key: 'jump', label: 'Salto', value: `${plan.jump.size} (octeto ${plan.jump.octet})` },
    { key: 'perSubnet', label: 'Hosts por subred', value: fmt(plan.usableHosts) },
    { key: 'perSubnet', label: 'Subredes', value: fmt(plan.subnets) },
  ];
}

function summaryRows(plan) {
  return [
    summaryRow('Red', plan.network.toString(), plan.network, plan.distribution),
    summaryRow('Máscara', `${plan.mask} /${plan.mask.prefix}`, plan.mask.toAddress(), plan.distribution),
    summaryRow('Bits R · S · H', `${plan.networkBits} · ${plan.borrowedBits} · ${plan.hostBits}`),
    summaryRow('Subredes', fmt(plan.subnets)),
    summaryRow('Hosts / subred', fmt(plan.usableHosts)),
    summaryRow('Salto', `${plan.jump.size} en el octeto ${plan.jump.octet}`),
  ];
}
