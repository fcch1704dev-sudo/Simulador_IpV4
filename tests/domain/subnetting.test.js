import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ClassifierService } from '../../src/domain/services/ClassifierService.js';
import { NetworkAnalysisService } from '../../src/domain/services/NetworkAnalysisService.js';
import { SubnettingStrategyFactory } from '../../src/domain/strategies/SubnettingStrategyFactory.js';
import { TABLE_MODE } from '../../src/domain/services/AddressTable.js';
import { InvalidInputError } from '../../src/domain/errors/InvalidInputError.js';

const bank = JSON.parse(readFileSync(new URL('../casos_banco.json', import.meta.url), 'utf8'));
const byType = (type) => bank.filter((c) => c.tipo === type);

const classifier = new ClassifierService();
const analysis = new NetworkAnalysisService(classifier);
const factory = new SubnettingStrategyFactory(classifier);

/** Compara la tabla (sin la fila "⋮") con las filas esperadas del banco. */
function assertTable(table, expected, label) {
  const rows = table.rows().filter((r) => !r.gap).map((s) => s.toRow());
  assert.equal(rows.length, expected.length, `${label}: cantidad de filas`);
  rows.forEach((row, i) => {
    const e = expected[i];
    assert.deepEqual(
      [row.ordinal, row.index, row.network, row.firstHost, row.lastHost, row.broadcast, row.mask],
      [e.ordinal, e.indice, e.red, e.primera, e.ultima, e.broadcast, e.mascara],
      `${label}: fila ${e.ordinal}`);
  });
}

test('Banco bloque IV (36–50): máscara, subredes, hosts y salto', () => {
  for (const c of byType('mascara')) {
    const r = analysis.maskDetails(...c.entrada);
    const e = c.esperado;
    assert.deepEqual(
      [r.mask.toString(), r.mask.prefix, r.subnets, r.usableHosts, r.jump.size, r.jump.octet],
      [e.mascara, e.prefijo, e.subredes, e.utilizables, e.salto, e.octeto], `ejercicio ${c.n}`);
  }
});

test('Banco bloque V (51–65): red, broadcast y rango de una IP', () => {
  for (const c of byType('analizar')) {
    const { subnet } = analysis.analyze(...c.entrada);
    const e = c.esperado;
    assert.deepEqual(
      [subnet.network.toString(), subnet.broadcast.toString(), subnet.firstHost.toString(), subnet.lastHost.toString()],
      [e.red, e.broadcast, e.primera, e.ultima], `ejercicio ${c.n}`);
  }
});

test('Banco bloque VI (66–80): subnetting por cantidad de subredes', () => {
  const strategy = factory.create('subnets');
  for (const c of byType('subredes')) {
    assertTable(strategy.calculate(c.entrada[0], { subnets: c.entrada[1] }).table, c.esperado.tabla, `ejercicio ${c.n}`);
  }
});

test('Banco bloque VII (81–90): subnetting por cantidad de hosts', () => {
  const strategy = factory.create('hosts');
  for (const c of byType('hosts')) {
    assertTable(strategy.calculate(c.entrada[0], { hosts: c.entrada[1] }).table, c.esperado.tabla, `ejercicio ${c.n}`);
  }
});

test('Banco bloque VIII (91–100): combinado, con propuesta cuando no es viable', () => {
  const strategy = factory.create('combined');
  for (const c of byType('combinado')) {
    const [network, subnets, hosts] = c.entrada;
    const r = strategy.calculate(network, { subnets, hosts });
    assert.equal(r.viable, c.esperado.viable, `ejercicio ${c.n}: viabilidad`);
    assertTable(r.viable ? r.table : r.proposal.table, c.esperado.tabla, `ejercicio ${c.n}`);
  }
});

test('Ejercicio 94: la demostración explica por qué /24 no alcanza', () => {
  const r = factory.create('combined').calculate('192.168.40.0', { subnets: 10, hosts: 25 });
  assert.equal(r.neededBits, 9);
  assert.equal(r.availableBits, 8);
  assert.deepEqual(r.proof.keepingSubnets, { hostBits: 4, hosts: 14 });   // 14 < 25 hosts
  assert.deepEqual(r.proof.keepingHosts, { subnetBits: 3, subnets: 8 });  // 8 < 10 subredes
  assert.equal(r.proposal.network.toString(), '172.16.0.0');
});

test('Análisis: índice de subred, número de host y casos especiales', () => {
  const r = analysis.analyze('192.168.1.75', '/26');
  assert.equal(r.subnet.ordinal, 2);
  assert.equal(r.hostNumber, 11);
  assert.equal(r.distribution.join(''), 'R'.repeat(24) + 'SS' + 'H'.repeat(6));
  assert.equal(analysis.analyze('192.168.1.64', '/26').isNetworkAddress, true);
  assert.equal(analysis.analyze('192.168.1.127', '/26').isBroadcastAddress, true);
});

test('Tabla: modo resumen (5 + ⋮ + 2) y modo todas', () => {
  const { table } = factory.create('subnets').calculate('192.168.30.0', { subnets: 12 });
  const summary = table.rows();
  assert.equal(summary.length, 8);
  assert.deepEqual(summary[5], { gap: true, from: 6, to: 14 });
  assert.equal(table.rows(TABLE_MODE.ALL).length, 16);
});

test('Entradas inválidas se rechazan con mensaje claro', () => {
  const invalid = [
    () => analysis.analyze('192.168.1.300', '/24'),          // octeto > 255
    () => analysis.analyze('192.168.1.10', '255.255.0.255'),  // máscara no contigua
    () => analysis.analyze('192.168.1.10', '/31'),            // sin hosts utilizables
    () => analysis.analyze('192.168.1.10', '/20'),            // menor que la clase C
    () => analysis.analyze('224.0.0.5', '/24'),               // clase D
    () => factory.create('subnets').calculate('192.168.1.0', { subnets: 'diez' }),
    () => factory.create('subnets').calculate('192.168.1.0', { subnets: 100 }),  // C admite hasta 64
    () => factory.create('hosts').calculate('192.168.1.0', { hosts: 200 }),      // no deja bits de subred
  ];
  invalid.forEach((fn, i) => assert.throws(fn, InvalidInputError, `caso inválido ${i + 1}`));
});

test('Factory: crea las tres estrategias y rechaza un tipo desconocido', () => {
  assert.deepEqual(SubnettingStrategyFactory.kinds, ['subnets', 'hosts', 'combined']);
  assert.throws(() => factory.create('vlsm'), /desconocido/);
});
