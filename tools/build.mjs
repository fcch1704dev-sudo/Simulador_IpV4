/**
 * Empaquetador mínimo: junta todos los módulos ES en un único index.html que funciona con doble clic.
 * (Los navegadores bloquean "import" cuando la página se abre como archivo, sin servidor.)
 * Cada módulo queda en su propia función, así dos archivos pueden tener constantes con el mismo nombre.
 * Genera index.html (doble clic) y dist/index.html (para publicar en la web).
 * Uso: npm run build
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const IMPORT = /^import\s*\{([^}]*)\}\s*from\s*'([^']+)';\s*$/gm;
const EXPORT = /^export\s+(?:async\s+)?(class|function|const|let)\s+([A-Za-z_$][\w$]*)/gm;

const modules = new Map();   // ruta → { id, code, exports }
const order = [];

function load(file, stack = []) {
  if (modules.has(file)) return modules.get(file);
  if (stack.includes(file)) throw new Error(`Importación circular: ${[...stack, file].map((f) => relative(root, f)).join(' → ')}`);
  const source = readFileSync(file, 'utf8');

  const imports = [...source.matchAll(IMPORT)].map(([, names, spec]) => ({ names: names.trim(), file: resolve(dirname(file), spec) }));
  imports.forEach((imp) => load(imp.file, [...stack, file]));   // primero las dependencias

  const exports = [...source.matchAll(EXPORT)].map((m) => m[2]);
  // import { a as b } se traduce a la desestructuración const { a: b }
  const header = imports.map((imp) => `const { ${imp.names.replace(/\s+as\s+/g, ': ')} } = ${modules.get(imp.file).id};`).join('\n');
  const body = source.replace(IMPORT, '').replace(/^export\s+/gm, '');
  const entry = { id: `__m${order.length}`, file, exports, code: `${header}\n${body}` };
  modules.set(file, entry);
  order.push(entry);
  return entry;
}

load(resolve(root, 'src/app.js'));

const bundle = order.map((m) => `/* ${relative(root, m.file).replaceAll('\\', '/')} */\nconst ${m.id} = (() => {\n${m.code}\nreturn { ${m.exports.join(', ')} };\n})();`).join('\n\n');
new Function(bundle);   // si el paquete tiene un error de sintaxis, el build falla aquí y no deja un index.html roto
// Las fuentes se incrustan en base64: el index.html queda como un solo archivo que funciona sin internet.
const css = readFileSync(resolve(root, 'src/styles/main.css'), 'utf8')
  .replace(/url\('(fonts\/[^']+\.woff2)'\)/g, (_, path) => `url(data:font/woff2;base64,${readFileSync(resolve(root, 'src/styles', path)).toString('base64')})`);
const html = readFileSync(resolve(root, 'dev.html'), 'utf8')
  .replace('<link rel="stylesheet" href="src/styles/main.css">', () => `<style>\n${css}</style>`)
  .replace('<script type="module" src="src/app.js"></script>', () => `<script>\n'use strict';\n${bundle}\n</script>`)
  .replace('<title>', '<!-- Archivo generado con "npm run build" a partir de src/. No editar a mano. -->\n<title>');

writeFileSync(resolve(root, 'index.html'), html);
// dist/ es la carpeta que se sube al hosting (Cloudflare Pages): solo la aplicación, sin el código fuente.
mkdirSync(resolve(root, 'dist'), { recursive: true });
writeFileSync(resolve(root, 'dist/index.html'), html);
console.log(`index.html generado: ${order.length} módulos, ${(html.length / 1024).toFixed(0)} KB`);
