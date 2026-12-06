import { formatCount as fmt } from '../domain/validation/parseCount.js';

/** Piezas de HTML reutilizables. Todo texto pasa por escapeHtml: nada que escriba el usuario se interpreta como HTML. */

export function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Convierte el marcado de los cálculos: [[resaltado]] y ((tenue)). */
export function markup(text) {
  return escapeHtml(text)
    .replace(/\[\[(.*?)\]\]/g, '<span class="k">$1</span>')
    .replace(/\(\((.*?)\)\)/g, '<span class="m">$1</span>');
}

/** Tablero de 32 bits: una fila por dirección, cada bit coloreado según su zona R / S / H. */
export function bitBoard({ rows, legend = [] }) {
  const head = `<div class="brow head"><span></span>${[1, 2, 3, 4].map((n) => `<span class="octhead">Octeto ${n}</span>`).join('')}<span></span></div>`;
  const body = rows.map((row) => {
    const octets = [0, 1, 2, 3].map((o) => {
      if (row.hiddenOctets.includes(o + 1)) return `<div class="oct">${'<span class="bit X">·</span>'.repeat(8)}</div>`;
      const bits = [...row.bits.slice(o * 8, o * 8 + 8)].map((bit, j) => `<span class="bit ${row.zones[o * 8 + j]}">${bit}</span>`);
      return `<div class="oct">${bits.join('')}</div>`;
    });
    const decimal = row.decimal.split('.').map((d, i) => (row.hiddenOctets.includes(i + 1) ? '?' : d)).join('.');
    return `<div class="brow"><span class="l">${escapeHtml(row.label)}</span>${octets.join('')}<span class="d">${decimal}</span></div>`;
  });
  const legendHtml = legend.map((l) => `<span class="lg ${l.zone}">${escapeHtml(l.text)}</span>`).join('');
  return `<div class="board" role="img" aria-label="Tablero de 32 bits">${head}${body.join('')}<div class="legend">${legendHtml}</div></div>`;
}

export function calcBlock(lines) {
  return `<div class="calc">${lines.map(markup).join('\n')}</div>`;
}

/** Resumen final: valor en decimal y, debajo, sus bits con la parte de subred resaltada. */
export function summaryList(rows) {
  const bitsLine = (bits, zones) => [0, 1, 2, 3]
    .map((o) => [...bits.slice(o * 8, o * 8 + 8)].map((b, j) => (zones?.[o * 8 + j] === 'S' ? `<b>${b}</b>` : b)).join(''))
    .join('.');
  return `<div class="sum">${rows.map((r) => `<div class="srow"><span class="a">${escapeHtml(r.label)}</span><span class="b">${escapeHtml(r.value)}</span>${
    r.bits ? `<span class="c">${bitsLine(r.bits, r.zones)}</span>` : ''}</div>`).join('')}</div>`;
}

/** Tabla de direcciones (req. 22): resumen 5 + ⋮ + 2, o todas paginadas de 256 en 256. */
export function addressTable(table, { showAll, limit }) {
  const rows = showAll ? table.firstRows(limit) : table.rows();
  const canExpand = table.total > 7;
  const body = rows.map((row) => (row.gap
    ? `<tr class="gap"><td colspan="6">⋮ subredes ${fmt(row.from)} a ${fmt(row.to)}</td></tr>`
    : `<tr><td>${row.ordinal}</td><td>${row.network}</td><td>${row.firstHost}</td><td>${row.lastHost}</td><td>${row.broadcast}</td><td>/${row.mask.prefix}</td></tr>`)).join('');
  const more = showAll && limit < table.total
    ? `<button class="btn ghost small" data-action="showMoreRows">Mostrar 256 más (${fmt(limit)} de ${fmt(table.total)})</button>` : '';
  return `<div class="tablewrap">
    <div class="tablehead"><span>${fmt(table.total)} subredes · máscara ${table.mask} /${table.mask.prefix}</span>
      ${canExpand ? `<button class="btn ghost small" data-action="toggleTableAll">${showAll ? 'Ver resumen' : 'Ver todas'}</button>` : ''}</div>
    <div class="scroll"><table><thead><tr><th>N.°</th><th>Subred</th><th>Primera utilizable</th><th>Última utilizable</th><th>Broadcast</th><th>Máscara</th></tr></thead>
    <tbody>${body}</tbody></table></div>${more}</div>`;
}
