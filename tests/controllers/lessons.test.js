import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createModules } from '../../src/compositionRoot.js';

const modules = createModules();
const optionsOf = (m) => (m.options.length ? m.options.map((o) => o.id) : [null]);
const examplesOf = (m, option) => (option ? m.examples[option] : m.examples);

test('Cada ejemplo de cada módulo arma una lección válida', () => {
  for (const m of modules) {
    for (const option of optionsOf(m)) {
      for (const ex of examplesOf(m, option)) {
        const label = `${m.name} / ${option ?? '-'} / ${ex.label}`;
        const lesson = m.build(ex.values, option);
        assert.ok(lesson.steps.length >= 3, `${label}: pasos`);
        assert.ok(lesson.steps.at(-1).final, `${label}: termina en resumen`);
        for (const step of lesson.steps) {
          assert.ok(step.title && step.why, `${label}: cada paso tiene título y "por qué"`);
          if (step.quiz) assert.ok(step.quiz.answer !== '', `${label}: pregunta con respuesta`);
        }
        const revealed = new Set(lesson.steps.flatMap((s) => s.reveals));
        for (const r of lesson.results) assert.ok(revealed.has(r.key), `${label}: el dato "${r.label}" se revela en algún paso`);
      }
    }
  }
});

test('Los resultados de la lección coinciden con el banco', () => {
  const byId = Object.fromEntries(modules.map((m) => [m.id, m]));
  const value = (lesson, label) => lesson.results.find((r) => r.label === label).value;

  const mask = byId.mask.build({ ip: '192.168.1.75', mask: '/26' });
  assert.equal(value(mask, 'Red'), '192.168.1.64');
  assert.equal(value(mask, 'Broadcast'), '192.168.1.127');

  const conv = byId.conversion.build({ value: '11000000.10101000.00000001.00010100' });
  assert.equal(value(conv, 'Decimal'), '192.168.1.20');

  const rejected = byId.subnetting.build({ network: '192.168.40.0', subnets: '10', hosts: '25' }, 'combined');
  assert.equal(value(rejected, 'Viable'), 'No');
  assert.equal(value(rejected, 'Red propuesta'), '172.16.0.0 /16');

  const locate = byId.locator.build({ network: '192.168.0.0', mask: '/29', number: '15' }, 'locateSubnet');
  assert.equal(locate.results.filter((r) => r.label === 'Red')[0].value, '192.168.0.112');
});

test('Ejemplo de la guía (192.168.1.75 /26): subred ordinal 2 y número de host 11', () => {
  const mask = createModules().find((m) => m.id === 'mask').build({ ip: '192.168.1.75', mask: '/26' });
  const value = (label) => mask.results.find((r) => r.label === label).value;
  assert.deepEqual([value('Subredes'), value('Hosts'), value('Subred N.°'), value('N.° de host')], ['4', '62', '2', '11']);
});
