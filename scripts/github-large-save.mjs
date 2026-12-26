// Large Keystatic saves: upload each Git blob separately, then publish one
// atomic commit. No new credentials, storage service, or public upload route.
const MiB = 1024 * 1024;
export const LARGE_SAVE_BYTES = 8 * MiB;
export const MAX_FILE_BYTES = 100 * MiB;
export function shouldUseLargeSave(additions) {
  return additions.some(file => /\.(mp4|mov|webm|m4v)$/i.test(file.path)) ||
    additions.reduce((total, file) => total + file.contents.byteLength, 0) > LARGE_SAVE_BYTES;
}

export async function saveLargeGitHubChange({ owner, name, branch, expectedHead, additions, deletions, token, message, encode, fetchImpl = fetch }) {
  if (!token || !expectedHead) throw new Error('Vuelve a iniciar sesión en Keystatic e inténtalo de nuevo.');
  for (const file of additions) {
    if (file.contents.byteLength > MAX_FILE_BYTES) {
      throw new Error(`El archivo ${file.path.split('/').pop()} supera los 100 MiB permitidos por GitHub. Exporta una versión más ligera antes de guardarlo.`);
    }
  }
  const root = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/git`;
  const ref = `heads/${branch.split('/').map(encodeURIComponent).join('/')}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' };
  async function call(path, method = 'GET', body, stage = 'guardar') {
    const response = await fetchImpl(`${root}/${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }).catch(() => {
      throw new Error(`No se pudo conectar con GitHub al ${stage}. Comprueba tu conexión e inténtalo de nuevo.`);
    });
    if (!response.ok) {
      let detail = '';
      try { const json = await response.json(); detail = typeof json.message === 'string' ? `: ${json.message}` : ''; } catch {}
      throw new Error(`GitHub rechazó la operación al ${stage} (HTTP ${response.status})${detail}`);
    }
    return response.json();
  }
  const conflict = 'El proyecto ha cambiado mientras lo editabas. No se ha sobrescrito ningún contenido. Recarga antes de guardar de nuevo.';
  const initial = await call(`ref/${ref}`, 'GET', undefined, 'comprobar la rama');
  if (initial.object?.sha !== expectedHead) throw new Error(conflict);
  const base = await call(`commits/${expectedHead}`, 'GET', undefined, 'leer la versión actual');
  if (!base.tree?.sha) throw new Error('No se pudo leer el árbol del repositorio.');
  const tree = [];
  for (const file of additions) {
    const blob = await call('blobs', 'POST', { content: encode(file.contents), encoding: 'base64' }, `subir ${file.path.split('/').pop()}`);
    if (!blob.sha) throw new Error('GitHub no devolvió el identificador del archivo.');
    tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const addedPaths = new Set(additions.map(file => file.path));
  for (const file of deletions) if (!addedPaths.has(file.path)) tree.push({ path: file.path, mode: '100644', type: 'blob', sha: null });
  if (!tree.length) return expectedHead;
  const nextTree = await call('trees', 'POST', { base_tree: base.tree.sha, tree }, 'preparar los cambios');
  if (!nextTree.sha) throw new Error('GitHub no devolvió el árbol actualizado.');
  const commit = await call('commits', 'POST', { message, tree: nextTree.sha, parents: [expectedHead] }, 'crear el guardado');
  if (!commit.sha) throw new Error('GitHub no devolvió el nuevo guardado.');
  // Non-forced update prevents overwriting a concurrent editor's changes.
  const latest = await call(`ref/${ref}`, 'GET', undefined, 'comprobar que no hay cambios nuevos');
  if (latest.object?.sha !== expectedHead) throw new Error(conflict);
  await call(`refs/${ref}`, 'PATCH', { sha: commit.sha, force: false }, 'publicar los cambios');
  return commit.sha;
}
