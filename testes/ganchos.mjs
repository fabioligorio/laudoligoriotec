import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const RAIZ = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

export async function resolve(especificador, contexto, proximo) {
  let alvo = null;
  if (especificador.startsWith('@/')) alvo = path.join(RAIZ, especificador.slice(2));
  else if ((especificador.startsWith('./') || especificador.startsWith('../')) && contexto.parentURL?.startsWith('file:')) {
    alvo = path.resolve(path.dirname(fileURLToPath(contexto.parentURL)), especificador);
  }
  if (alvo && !path.extname(alvo) && existsSync(alvo + '.js')) alvo += '.js';
  if (alvo && existsSync(alvo)) return { url: pathToFileURL(alvo).href, shortCircuit: true };
  return proximo(especificador, contexto);
}

export async function load(url, contexto, proximo) {
  if (url.startsWith('file:') && fileURLToPath(url).startsWith(path.join(RAIZ, 'lib')) && url.endsWith('.js')) {
    return { format: 'module', source: await readFile(fileURLToPath(url), 'utf8'), shortCircuit: true };
  }
  return proximo(url, contexto);
}
