import { View } from './View.js';
import { escapeHtml, bitBoard, calcBlock, summaryList, addressTable } from './components.js';
import { isLocked } from './selectors.js';

/** Contenido central: un paso a la vez (o su pregunta en modo práctica) y la navegación. */
export class StepView extends View {
  #lastStep = '';

  constructor(root, actions) {
    super(root, actions);
    root.addEventListener('submit', (event) => {
      event.preventDefault();
      this.actions.answerQuiz(event.target.elements.answer.value);
    });
    // Flechas ← → para avanzar, salvo cuando se está escribiendo en un campo
    document.addEventListener('keydown', (event) => {
      if (event.target.closest('input, textarea') || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') this.actions.nextStep();
      if (event.key === 'ArrowLeft') this.actions.prevStep();
    });
  }

  render(state) {
    const { lesson, step: index } = state;
    if (!lesson) {
      this.root.innerHTML = state.error ? '' : '<p class="empty">Escribe los datos y pulsa Calcular, o usa «Cargar ejemplo del banco».</p>';
      return;
    }
    const step = lesson.steps[index];
    const locked = isLocked(state, index);
    const total = lesson.steps.length;

    this.root.innerHTML = `
      <div class="stephead"><span class="n">${step.final ? 'Final' : `Paso ${index + 1}`}</span><h3>${escapeHtml(step.title)}</h3></div>
      <p class="why">${escapeHtml(step.why)}</p>
      ${locked ? this.#quiz(step.quiz, state.quizFeedback) : this.#content(step, state, index)}
      <div class="nav">
        <button class="btn ghost" data-action="prevStep" ${index === 0 ? 'disabled' : ''}>← Anterior</button>
        <small>${index + 1} / ${total}</small>
        <button class="btn" data-action="nextStep" ${index === total - 1 ? 'disabled' : ''}>${index === total - 2 ? 'Ver resumen →' : 'Siguiente →'}</button>
      </div>`;

    const stepKey = `${lesson.heading}|${index}|${locked}`;
    if (locked && stepKey !== this.#lastStep) this.root.querySelector('#answer')?.focus();
    this.#lastStep = stepKey;
  }

  #content(step, state, index) {
    return [
      state.practice && step.quiz && state.solved.has(index) ? `<p class="solved">✓ Correcto: ${escapeHtml(step.quiz.answer)}</p>` : '',
      step.summary ? summaryList(step.summary) : '',
      step.board ? bitBoard(step.board) : '',
      step.table ? addressTable(step.table, { showAll: state.tableAll, limit: state.tableLimit }) : '',
      step.calc ? calcBlock(step.calc) : '',
    ].join('');
  }

  #quiz(quiz, feedback) {
    return `<div class="quiz">
      <p>${escapeHtml(quiz.question)}</p>
      <form class="row"><input id="answer" name="answer" autocomplete="off" spellcheck="false" placeholder="Tu respuesta" aria-label="Tu respuesta">
        <button class="btn" type="submit">Comprobar</button></form>
      <div class="fb" role="status">${escapeHtml(feedback ?? '')}</div>
      <button class="skip" data-action="revealAnswer">Mostrar la solución</button></div>`;
  }
}
