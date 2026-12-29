// Lists every [placeholder] still waiting in src/content.js.
import content from '../src/content.js';
const left = [];
(function walk(v, path) {
  if (typeof v === 'string') { for (const m of v.match(/\[[^\]]*\]/g) ?? []) left.push(`${path}  ${m}`); }
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
})(content, '');
console.log(left.length ? `${left.length} still to write in src/content.js:\n\n${left.join('\n')}` : 'Nothing left to write. It is ready for her.');
