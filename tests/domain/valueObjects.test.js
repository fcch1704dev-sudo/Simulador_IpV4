import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IPv4Address } from '../../src/domain/valueObjects/IPv4Address.js';
import { SubnetMask } from '../../src/domain/valueObjects/SubnetMask.js';
import { InvalidInputError } from '../../src/domain/errors/InvalidInputError.js';

test('IPv4Address convierte decimal ↔ binario (banco, ejercicio 1)', () => {
  const ip = IPv4Address.fromString('192.168.1.10');
  assert.equal(ip.toBinary(), '11000000.10101000.00000001.00001010');
  assert.equal(ip.toString(), '192.168.1.10');
});

test('IPv4Address no produce negativos en direcciones altas', () => {
  const ip = IPv4Address.fromString('223.255.128.127');
  assert.ok(ip.toInteger() > 0);
  assert.equal(ip.toString(), '223.255.128.127');
});

test('IPv4Address rechaza entradas inválidas con InvalidInputError', () => {
  for (const bad of ['192.168.1.300', '192.168.1', '192.abc.1.1', '', '1.2.3.4.5']) {
    assert.throws(() => IPv4Address.fromString(bad), InvalidInputError, bad);
  }
});

test('IPv4Address es inmutable', () => {
  const ip = IPv4Address.fromString('10.0.0.1');
  assert.throws(() => { ip.extra = 1; }, TypeError);
});

test('SubnetMask acepta prefijo y decimal punteado', () => {
  assert.equal(SubnetMask.fromString('/26').toString(), '255.255.255.192');
  assert.equal(SubnetMask.fromString('26').prefix, 26);
  assert.equal(SubnetMask.fromString('255.255.240.0').prefix, 20);
});

test('SubnetMask rechaza máscaras no contiguas y prefijos inexistentes', () => {
  assert.throws(() => SubnetMask.fromString('255.255.0.255'), InvalidInputError);
  assert.throws(() => SubnetMask.fromString('/33'), InvalidInputError);
});

test('SubnetMask calcula bloque y salto (banco, ejercicio 59: /22)', () => {
  const mask = SubnetMask.fromPrefix(22);
  assert.equal(mask.blockSize, 1024);
  assert.deepEqual(mask.jump(), { octet: 3, value: 252, size: 4 });
});

test('AND y OR dan red y broadcast (banco, ejercicio 51: 192.168.1.75 /26)', () => {
  const ip = IPv4Address.fromString('192.168.1.75');
  const mask = SubnetMask.fromPrefix(26);
  const network = ip.and(mask);
  assert.equal(network.toString(), '192.168.1.64');
  assert.equal(network.or(mask.wildcard()).toString(), '192.168.1.127');
});
