import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ConversionService, successiveDivisions } from '../../src/domain/services/ConversionService.js';
import { ClassifierService } from '../../src/domain/services/ClassifierService.js';
import { InvalidInputError } from '../../src/domain/errors/InvalidInputError.js';

const bank = JSON.parse(readFileSync(new URL('../casos_banco.json', import.meta.url), 'utf8'));
const byType = (type) => bank.filter((c) => c.tipo === type);
const conversion = new ConversionService();
const classifier = new ClassifierService();

test('Banco bloque I (1–10): decimal → binario', () => {
  for (const c of byType('dec2bin')) {
    assert.equal(conversion.decimalToBinary(c.entrada[0]).binary, c.esperado.binario, `ejercicio ${c.n}`);
  }
});

test('Banco bloque II (11–20): binario → decimal', () => {
  for (const c of byType('bin2dec')) {
    assert.equal(conversion.binaryToDecimal(c.entrada[0]).decimal, c.esperado.decimal, `ejercicio ${c.n}`);
  }
});

test('Banco bloque III (21–35): clase, tipo y red original', () => {
  for (const c of byType('clase')) {
    const r = classifier.classify(c.entrada[0]);
    assert.equal(r.ipClass.letter, c.esperado.clase, `ejercicio ${c.n} clase`);
    assert.equal(r.networkBits, c.esperado.prefijo, `ejercicio ${c.n} prefijo`);
    assert.equal(r.type.kind, c.esperado.tipo, `ejercicio ${c.n} tipo`);
    assert.equal(r.network.toString(), c.esperado.red, `ejercicio ${c.n} red`);
  }
});

test('Divisiones sucesivas de 10: restos 0,1,0,1 → 1010', () => {
  const rows = successiveDivisions(10);
  assert.equal(rows.map((r) => r.remainder).reverse().join(''), '1010');
});

test('convert() detecta la dirección de la conversión', () => {
  assert.equal(conversion.convert('192.168.1.10').direction, 'decimalToBinary');
  assert.equal(conversion.convert('11000000.10101000.00000001.00010100').decimal, '192.168.1.20');
});

test('Clasifica direcciones de uso especial', () => {
  assert.equal(classifier.classify('127.0.0.1').type.kind, 'Uso especial');
  assert.equal(classifier.classify('169.254.10.1').type.kind, 'Uso especial');
  const multicast = classifier.classify('224.0.0.5');
  assert.equal(multicast.ipClass.letter, 'D');
  assert.equal(multicast.defaultMask, undefined);
});

test('Binario mal formado se rechaza', () => {
  assert.throws(() => conversion.binaryToDecimal('1100000.10101000.00000001.00010100'), InvalidInputError);
  assert.throws(() => conversion.binaryToDecimal('11000000.10101000.00000001.0001010X'), InvalidInputError);
});
