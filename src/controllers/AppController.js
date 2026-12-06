import { InvalidInputError } from '../domain/errors/InvalidInputError.js';
import { stateKey } from '../app/state.js';

const TABLE_PAGE = 256;

const examplesFor = (module, option) => (option ? module.examples[option] : module.examples);

/** Compara respuestas sin importar tildes, mayúsculas, espacios, puntos o "/". */
function normalizeAnswer(text) {
  return String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[\s./]/g, '');
}

/**
 * Controlador principal (la C de MVC): recibe las acciones del usuario,
 * pide el cálculo al módulo activo y actualiza el Store. No dibuja nada.
 */
export class AppController {
  #store;
  #modules;
  #preferences;
  #clipboard;

  constructor(store, modules, preferences, clipboard) {
    this.#store = store;
    this.#modules = modules;
    this.#preferences = preferences;
    this.#clipboard = clipboard;
  }

  start() {
    this.#store.update({
      theme: this.#preferences.get('theme') ?? 'light',
      practice: this.#preferences.get('practice') === 'on',
    });
    this.selectModule(this.#modules[0].id);
  }

  /* ---------- Navegación entre módulos ---------- */

  selectModule(moduleId) {
    const module = this.#module(moduleId);
    if (!module) return;
    const option = this.#state.options[moduleId] ?? module.options[0]?.id ?? null;
    this.#enter(moduleId, option);
  }

  selectOption(option) {
    const { moduleId, options } = this.#state;
    this.#store.update({ options: { ...options, [moduleId]: option } });
    this.#enter(moduleId, option);
  }

  /* ---------- Formulario ---------- */

  submit(values) {
    const key = this.#key();
    this.#store.update({
      values: { ...this.#state.values, [key]: values },
      exampleLabels: { ...this.#state.exampleLabels, [key]: null },
    });
    this.#calculate(values);
  }

  /** Recorre los ejemplos del banco del módulo activo, uno por clic. */
  loadExample() {
    const key = this.#key();
    const list = examplesFor(this.#module(), this.#state.option);
    const index = ((this.#state.exampleIndex[key] ?? -1) + 1) % list.length;
    const example = list[index];
    this.#store.update({
      exampleIndex: { ...this.#state.exampleIndex, [key]: index },
      exampleLabels: { ...this.#state.exampleLabels, [key]: example.label },
      values: { ...this.#state.values, [key]: example.values },
      formVersion: this.#state.formVersion + 1,   // pide a la vista reescribir los campos
    });
    this.#calculate(example.values);
  }

  /* ---------- Paso a paso ---------- */

  goToStep(index) {
    const step = Number(index);
    const total = this.#state.lesson?.steps.length ?? 0;
    if (step >= 0 && step < total) this.#store.update({ step, quizFeedback: null });
  }

  nextStep() { this.goToStep(this.#state.step + 1); }

  prevStep() { this.goToStep(this.#state.step - 1); }

  /* ---------- Modo práctica (PLUS) ---------- */

  togglePractice() {
    const practice = !this.#state.practice;
    this.#preferences.set('practice', practice ? 'on' : 'off');
    this.#store.update({ practice, quizFeedback: null });
  }

  answerQuiz(text) {
    const { lesson, step } = this.#state;
    const quiz = lesson.steps[step].quiz;
    if (normalizeAnswer(text) === normalizeAnswer(quiz.answer)) this.revealAnswer();
    else this.#store.update({ quizFeedback: `Aún no. Pista: ${quiz.hint}` });
  }

  revealAnswer() {
    const { solved, step } = this.#state;
    this.#store.update({ solved: new Set([...solved, step]), quizFeedback: null });
  }

  /* ---------- Preferencias y utilidades ---------- */

  toggleTheme() {
    const theme = this.#state.theme === 'dark' ? 'light' : 'dark';
    this.#preferences.set('theme', theme);
    this.#store.update({ theme });
  }

  toggleTableAll() {
    this.#store.update({ tableAll: !this.#state.tableAll, tableLimit: TABLE_PAGE });
  }

  showMoreRows() {
    this.#store.update({ tableLimit: this.#state.tableLimit + TABLE_PAGE });
  }

  copy(text) {
    return this.#clipboard.copy(text);
  }

  /* ---------- Internos ---------- */

  get #state() {
    return this.#store.state;
  }

  #module(moduleId = this.#state.moduleId) {
    return this.#modules.find((m) => m.id === moduleId);
  }

  #key() {
    return stateKey(this.#state.moduleId, this.#state.option);
  }

  #enter(moduleId, option) {
    this.#store.update({ moduleId, option, formVersion: this.#state.formVersion + 1 });
    const saved = this.#state.values[this.#key()];
    if (saved) this.#calculate(saved);
    else this.loadExample();
  }

  /** Un error de entrada se muestra junto al campo; cualquier otro es un fallo del programa. */
  #calculate(values) {
    try {
      const lesson = this.#module().build(values, this.#state.option);
      this.#store.update({ lesson, step: 0, solved: new Set(), error: null, quizFeedback: null, tableAll: false, tableLimit: TABLE_PAGE });
    } catch (error) {
      const expected = error instanceof InvalidInputError;
      if (!expected) console.error(error);
      this.#store.update({
        lesson: null,
        error: { message: expected ? error.message : 'Ocurrió un error inesperado. Revise los datos ingresados.', field: expected ? error.field : null },
      });
    }
  }
}
