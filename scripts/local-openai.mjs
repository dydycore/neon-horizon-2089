import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';

export async function localDialogueEnv(enabled, file = '.env.local') {
  // Never import the whole environment or enable a model in ordinary dev mode.
  if (!enabled) return {};
  let values;
  try { values = parseEnv(await readFile(file, 'utf8')); }
  catch { throw new Error('Create .env.local from .env.example before running dev:openai.'); }
  const key = values.OPENAI_API_KEY?.trim();
  if (!key || !/^sk-[A-Za-z0-9_-]{12,}$/.test(key)) {
    throw new Error('Set OPENAI_API_KEY in .env.local. Do not paste it in the browser or a bug report.');
  }
  const model = values.OPENAI_MODEL?.trim();
  return {OPENAI_DIALOGUE_API_KEY: key, ...(model ? {OPENAI_MODEL: model} : {})};
}

export function localPreviewHeaders({headers, method, path, port, enabled}) {
  const clean = new Headers(headers);
  clean.delete('oai-authenticated-user-id');
  if (!enabled) return clean;
  const host = clean.get('host');
  if (host !== '127.0.0.1:'+port && host !== 'localhost:'+port) return null;
  if (method === 'POST' && path === '/api/chat') {
    if (clean.get('origin') !== 'http://'+host || clean.get('sec-fetch-site') === 'cross-site') return null;
    // In this loopback-only preview, locally verified requests share the
    // existing one-user dialogue rate limit. No client can set this header.
    clean.set('oai-authenticated-user-id','local-preview-player');
  }
  return clean;
}
