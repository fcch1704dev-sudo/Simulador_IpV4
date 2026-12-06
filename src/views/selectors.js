/** Lecturas derivadas del estado que comparten varias vistas. */

/** En modo práctica, un paso con pregunta queda bloqueado hasta que se responde. */
export function isLocked(state, index) {
  return Boolean(state.practice && state.lesson?.steps[index]?.quiz && !state.solved.has(index));
}

/** Claves de resultado ya calculadas: las de los pasos vistos y no bloqueados. */
export function revealedKeys(state) {
  if (!state.lesson) return new Set();
  return new Set(state.lesson.steps.slice(0, state.step + 1).filter((_, i) => !isLocked(state, i)).flatMap((s) => s.reveals));
}

export function progress(state) {
  const total = state.lesson ? state.lesson.steps.length - 1 : 0;
  return total ? Math.round((state.step / total) * 100) : 0;
}
