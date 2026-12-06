/** Adaptadores del navegador: aíslan localStorage y el portapapeles para que el controlador no dependa de ellos. */

export class LocalPreferences {
  get(key) {
    try { return localStorage.getItem(`simulador.${key}`); } catch { return null; }
  }

  set(key, value) {
    try { localStorage.setItem(`simulador.${key}`, value); } catch { /* sin almacenamiento: se ignora */ }
  }
}

export class BrowserClipboard {
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Respaldo para cuando la página se abre con doble clic (file://) y la API moderna no está disponible
      const area = Object.assign(document.createElement('textarea'), { value: text });
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
  }
}
