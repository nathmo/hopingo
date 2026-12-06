// A Python program as HTML, coloured: keywords, texts, numbers, comments,
// the names of functions being called. Pure text → text (items build their
// prompts with it; the screens show it).

const KW = new Set(['def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'break', 'continue', 'pass', 'import', 'from', 'as', 'True', 'False', 'None']);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function highlightLine(line) {
  let out = '';
  const re = /(#.*$)|([fF]?"(?:[^"\\]|\\.)*"?|[fF]?'(?:[^'\\]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_À-ɏ][A-Za-z0-9_À-ɏ]*)|(\?\?\?)|([\s\S])/g;
  let m;
  while ((m = re.exec(line))) {
    if (m[1]) out += `<span class="py-c">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="py-s">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="py-n">${m[3]}</span>`;
    else if (m[4]) out += KW.has(m[4]) ? `<span class="py-k">${m[4]}</span>` : line[re.lastIndex] === '(' ? `<span class="py-f">${esc(m[4])}</span>` : esc(m[4]);
    else if (m[5]) out += '<span class="py-hole">???</span>';
    else out += esc(m[6]);
  }
  return out;
}

// → <pre class="code-block py">…</pre>, with line numbers when asked.
export function codeHtml(src, { numbers = false, mark = null } = {}) {
  const lines = String(src).replace(/\n$/, '').split('\n');
  const body = lines.map((l, i) => `<span class="py-line${mark === i + 1 ? ' mark' : ''}">${numbers ? `<span class="py-no">${i + 1}</span>` : ''}${highlightLine(l) || ' '}</span>`).join('');
  return `<pre class="code-block py${numbers ? ' numbered' : ''}">${body}</pre>`;
}

// What the terminal shows, as a block.
export const screenHtml = (lines) => `<pre class="code-block py-screen">${lines.map(esc).join('\n') || ' '}</pre>`;
export { esc as escapeHtml };
