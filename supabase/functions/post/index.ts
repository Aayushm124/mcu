import { makeDesk } from './desk.js';

Deno.serve(makeDesk({ env: (name: string) => Deno.env.get(name) }));
