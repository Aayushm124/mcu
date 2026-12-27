// Writes the list of titles for the agent. Run it after adding a title: node tools/agent/titles.mjs
import { writeFileSync } from 'node:fs';
import titles from '../../src/data/titles.js';

const list = titles.map((t) => `  ${JSON.stringify(t.id ?? t.title)}: ${JSON.stringify(t.release)},`).join('\n');
writeFileSync(
  new URL('../../supabase/functions/post/titles.js', import.meta.url),
  `// Made by tools/agent/titles.mjs from src/data/titles.js. Don't edit it here.\nexport const TITLES = {\n${list}\n};\n`,
);
