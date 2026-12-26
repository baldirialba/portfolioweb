import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const scripts = dirname(fileURLToPath(import.meta.url));
const dir = join(scripts, '..', 'node_modules', '@keystatic', 'core');
const { version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
if (version !== '0.6.10') throw new Error(`Keystatic ${version}: review large-save integration before updating.`);
const target = join(dir, 'dist', 'keystatic-core-ui.js');
copyFileSync(join(scripts, 'github-large-save.mjs'), join(dir, 'dist', 'portfolio-large-save.mjs'));
let source = readFileSync(target, 'utf8');
const marker = '/* portfolio-large-save */';
if (!source.includes(marker)) {
  const hook = 'function useUpsertItem(args) {\n  const [state, setState]';
  const save = '        const runMutation = expectedHeadOid => mutate({';
  if (source.split(hook).length !== 2 || source.split(save).length !== 2) throw new Error('Keystatic integration anchor changed; refusing to patch.');
  source = `import { shouldUseLargeSave, saveLargeGitHubChange } from './portfolio-large-save.mjs';\n` + source.replace(hook, 'function useUpsertItem(args) {\n  const portfolioClient = useClient();\n  const [state, setState]').replace(save, `        ${marker}
        if (args.config.storage.kind === 'github' && shouldUseLargeSave(additions)) {
          const auth = await getAuth(args.config);
          await saveLargeGitHubChange({
            owner: repoInfo.owner, name: repoInfo.name, branch: branch.branchName,
            expectedHead: (override === null || override === void 0 ? void 0 : override.sha) ?? baseCommit,
            additions, deletions, token: auth?.accessToken,
            message: \`Update \${args.basePath}\`, encode: base64Encode
          });
          // Revalidate the existing branch query; the REST commit bypasses the
          // normalized cache update normally provided by the GraphQL mutation.
          try { await portfolioClient.query(GitHubAppShellQuery, { owner: repoInfo.owner, name: repoInfo.name }, { requestPolicy: 'network-only' }).toPromise(); } catch {}
          setState({ kind: 'updated' });
          return true;
        }
${save}`);
  writeFileSync(target, source);
}
