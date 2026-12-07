/**
 * Parser de Markdown propio, chico y SEGURO (sin dependencias).
 *
 * Produce un árbol de datos (no HTML). El HTML que venga escrito dentro del
 * Markdown se trata como texto: nunca se interpreta. El render (render.js)
 * crea nodos DOM con textContent, así que no hay forma de ejecutar scripts.
 *
 * Soporta: títulos (#…######), párrafos, **negrita**, *cursiva*, `código`,
 * [enlaces](url), ![imágenes](url), listas (con un nivel de anidado),
 * citas (>), bloques de código ``` (con lenguaje; ```mermaid se marca como
 * diagrama), tablas GFM y separadores (---).
 *
 * Puro (sin DOM): se prueba en tests/markdown.test.js.
 */

const SAFE_PROTOCOL = /^(https?:|mailto:)/i;
const ANY_PROTOCOL = /^[a-z][a-z0-9+.-]*:/i;

/**
 * URL segura o null. Permite http(s), mailto y rutas relativas o absolutas
 * del sitio; bloquea javascript:, data:, vbscript: y cualquier otro esquema.
 */
export function safeUrl(raw) {
  const url = String(raw ?? '').trim().replace(/[\u0000-\u001F\u007F\s]+/g, '');
  if (!url) return null;
  if (SAFE_PROTOCOL.test(url)) return url;
  if (ANY_PROTOCOL.test(url)) return null;
  if (url.startsWith('//')) return null; // protocolo implícito hacia otro host
  return url;
}

/** Identificador de ancla para un título ("Cómo empezar" → "como-empezar"). */
export function slugify(text) {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-') || 'seccion';
}

// ─── En línea ───────────────────────────────────────────────────────────

const INLINE = [
  { type: 'code', re: /`([^`]+)`/ },
  { type: 'image', re: /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/ },
  { type: 'link', re: /\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/ },
  { type: 'strong', re: /\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*|__([^_]+)__/ },
  { type: 'em', re: /\*([^*\s][^*]*)\*|(?<![\w])_([^_\s][^_]*)_(?![\w])/ },
  { type: 'autolink', re: /<(https?:\/\/[^>\s]+)>/ },
];

/** Texto en línea → nodos [{ type, ... }]. */
export function parseInline(text) {
  const nodes = [];
  let rest = String(text);
  while (rest) {
    let best = null;
    INLINE.forEach((rule) => {
      const m = rule.re.exec(rest);
      if (m && (!best || m.index < best.m.index)) best = { rule, m };
    });
    if (!best) { nodes.push({ type: 'text', text: rest }); break; }
    const { rule, m } = best;
    if (m.index > 0) nodes.push({ type: 'text', text: rest.slice(0, m.index) });
    if (rule.type === 'code') nodes.push({ type: 'code', text: m[1] });
    else if (rule.type === 'image') nodes.push({ type: 'image', alt: m[1], src: safeUrl(m[2]), title: m[3] ?? null });
    else if (rule.type === 'link') nodes.push({ type: 'link', href: safeUrl(m[2]), title: m[3] ?? null, children: parseInline(m[1]) });
    else if (rule.type === 'autolink') nodes.push({ type: 'link', href: safeUrl(m[1]), children: [{ type: 'text', text: m[1] }] });
    else nodes.push({ type: rule.type, children: parseInline(m[1] ?? m[2]) });
    rest = rest.slice(m.index + m[0].length);
  }
  return nodes;
}

// ─── Bloques ────────────────────────────────────────────────────────────

const RE = {
  fence: /^\s*(```|~~~)\s*([\w-]*)\s*$/,
  heading: /^(#{1,6})\s+(.*?)\s*#*\s*$/,
  hr: /^\s*([-*_])(\s*\1){2,}\s*$/,
  quote: /^\s*>\s?(.*)$/,
  item: /^(\s*)([-*+]|\d+[.)])\s+(.*)$/,
  tableSep: /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/,
  blank: /^\s*$/,
};

const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function parseList(lines, start) {
  const first = RE.item.exec(lines[start]);
  const baseIndent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = RE.item.exec(lines[i]);
    if (m && m[1].length === baseIndent && /\d/.test(m[2]) === ordered) {
      items.push({ text: [m[3]], sub: [] });
      i += 1;
      continue;
    }
    if (m && m[1].length > baseIndent && items.length) {
      const nested = parseList(lines, i);
      items[items.length - 1].sub.push(nested.node);
      i = nested.next;
      continue;
    }
    // Continuación de un ítem (línea con sangría, sin viñeta).
    if (!RE.blank.test(lines[i]) && /^\s{2,}\S/.test(lines[i]) && items.length) {
      items[items.length - 1].text.push(lines[i].trim());
      i += 1;
      continue;
    }
    break;
  }
  const node = {
    type: 'list',
    ordered,
    start: ordered ? Number.parseInt(first[2], 10) : null,
    items: items.map((it) => ({ children: parseInline(it.text.join(' ')), sub: it.sub })),
  };
  return { node, next: i };
}

/** Markdown → [bloques]. */
export function parseMarkdown(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  const usedIds = new Map();
  const uniqueId = (text) => {
    const base = slugify(text);
    const n = usedIds.get(base) ?? 0;
    usedIds.set(base, n + 1);
    return n ? `${base}-${n}` : base;
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (RE.blank.test(line)) { i += 1; continue; }

    const fence = RE.fence.exec(line);
    if (fence) {
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) { body.push(lines[i]); i += 1; }
      i += 1;
      const lang = fence[2].toLowerCase();
      blocks.push({ type: lang === 'mermaid' ? 'diagram' : 'code', lang, text: body.join('\n') });
      continue;
    }

    const heading = RE.heading.exec(line);
    if (heading) {
      const text = heading[2];
      blocks.push({ type: 'heading', level: heading[1].length, id: uniqueId(text.replace(/[*_`]/g, '')), text, children: parseInline(text) });
      i += 1;
      continue;
    }

    if (RE.hr.test(line)) { blocks.push({ type: 'hr' }); i += 1; continue; }

    if (line.includes('|') && i + 1 < lines.length && RE.tableSep.test(lines[i + 1])) {
      const header = splitRow(line);
      const align = splitRow(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : null));
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && !RE.blank.test(lines[i])) { rows.push(splitRow(lines[i])); i += 1; }
      blocks.push({
        type: 'table',
        align,
        header: header.map(parseInline),
        rows: rows.map((r) => header.map((_, c) => parseInline(r[c] ?? ''))),
      });
      continue;
    }

    if (RE.quote.test(line)) {
      const body = [];
      while (i < lines.length && RE.quote.test(lines[i])) { body.push(RE.quote.exec(lines[i])[1]); i += 1; }
      blocks.push({ type: 'quote', children: parseMarkdown(body.join('\n')) });
      continue;
    }

    if (RE.item.test(line)) {
      const { node, next } = parseList(lines, i);
      blocks.push(node);
      i = next;
      continue;
    }

    const para = [];
    while (i < lines.length && !RE.blank.test(lines[i]) && !RE.heading.test(lines[i]) && !RE.fence.test(lines[i])
      && !RE.quote.test(lines[i]) && !RE.item.test(lines[i]) && !RE.hr.test(lines[i])) {
      para.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', children: parseInline(para.join(' ')) });
  }
  return blocks;
}

/** Índice de títulos (para la navegación interna de un documento). */
export function tableOfContents(blocks, { maxLevel = 3 } = {}) {
  return blocks.filter((b) => b.type === 'heading' && b.level >= 2 && b.level <= maxLevel)
    .map((b) => ({ id: b.id, level: b.level, text: b.text.replace(/[*_`]/g, '') }));
}
