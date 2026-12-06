import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ClassifierService } from '../../src/domain/services/ClassifierService.js';
import { HostLocatorService } from '../../src/domain/services/HostLocatorService.js';
import { InvalidInputError } from '../../src/domain/errors/InvalidInputError.js';

const bank = JSON.parse(readFileSync(new URL('../casos_banco.json', import.meta.url), 'utf8'));
const doc = (n) => bank.find((c) => c.n === n);
const locator = new HostLocatorService(new ClassifierService());

test('D1 (req. 18): 172.16.48.101 /16 es el host 12 389', () => {
  const c = doc('D1');
  const r = locator.hostNumber(...c.entrada);
  assert.equal(r.number, c.esperado.numero);
  assert.equal(r.hostPortion, '0011000001100101');
});

test('D2 (req. 19): el host 330 108 de 10.0.0.0 /8 es 10.5.9.124', () => {
  const c = doc('D2');
  const r = locator.ipFromHostNumber(...c.entrada);
  assert.equal(r.address.toString(), c.esperado.ip);
  assert.equal(r.hostPortion.length, 24);
});

test('D3 (req. 20): 172.16.81.22 /20 está en la subred 6 (índice 5)', () => {
  const c = doc('D3');
  const r = locator.subnetOfHost(...c.entrada);
  assert.equal(r.subnetBits, '0101');
  assert.deepEqual([r.index, r.ordinal], [c.esperado.indice, c.esperado.ordinal]);
});

test('D4 (req. 21): la subred 15 de 192.168.0.0 /29 va de .112 a .119', () => {
  const c = doc('D4');
  const r = locator.locateSubnet(...c.entrada);
  assert.equal(r.subnet.network.toString(), c.esperado.red);
  assert.equal(r.subnet.broadcast.toString(), c.esperado.broadcast);
  assert.equal(r.subnetBits, '01110');
});

test('Localizar: entradas inválidas', () => {
  const invalid = [
    () => locator.hostNumber('192.168.1.0', '/24'),            // es la red
    () => locator.hostNumber('192.168.1.255', '/24'),          // es el broadcast
    () => locator.ipFromHostNumber('192.168.1.0', '/24', 255), // máximo 254
    () => locator.subnetOfHost('192.168.1.10', '/24'),         // sin bits de subred
    () => locator.locateSubnet('192.168.0.0', '/29', 33),      // /29 en clase C tiene 32 subredes
  ];
  invalid.forEach((fn, i) => assert.throws(fn, InvalidInputError, `caso ${i + 1}`));
});
