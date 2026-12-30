// Testes da guarda de escopo: node --test .claude/hooks/scope-guard.test.mjs
// Só entradas simuladas: nenhum comando daqui é executado e nada fora do
// projeto é aberto. O único arquivo criado é um link em test-results/.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, rmdirSync, symlinkSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const hook = fileURLToPath(new URL('./scope-guard.mjs', import.meta.url))
const root = resolve(dirname(hook), '..', '..')
const slashed = root.replaceAll('\\', '/')
const msys = slashed.replace(/^(\w):/, (_, d) => `/${d.toLowerCase()}`)

function callHook(input) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [hook])
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('error', fail)
    child.on('close', (status) => done({ status, stdout, stderr }))
    child.stdin.end(input)
  })
}

async function run(tool_name, tool_input, cwd = root) {
  const r = await callHook(JSON.stringify({ tool_name, tool_input, cwd }))
  // Bloqueio por erro interno não vale como acerto.
  assert.doesNotMatch(r.stderr, /não consegui conferir/)
  if (r.status === 2) return 'block'
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.includes('"ask"') ? 'ask' : 'pass'
}

function cases(title, expected, list) {
  describe(title, { concurrency: 8 }, () => {
    for (const [tool, value, cwd] of list) {
      const input = typeof value === 'string' ? { command: value } : value
      test(`${tool} ${JSON.stringify(value)}`, async () => {
        assert.equal(await run(tool, input, cwd), expected)
      })
    }
  })
}

cases('arquivo dentro passa', 'pass', [
  ['Read', { file_path: join(root, 'package.json') }],
  ['Read', { file_path: slashed.toUpperCase() + '/PACKAGE.JSON' }],
  ['Read', { file_path: `${msys}/package.json` }],
  ['Read', { file_path: join(root, '.env.example') }],
  ['Write', { file_path: join(root, 'src', 'pasta-nova', 'x.ts') }],
  ['Edit', { file_path: `${slashed}/src/../package.json` }],
  ['Edit', { file_path: join(root, 'src', 'vite-env.d.ts') }],
  ['Glob', { pattern: 'src/**/*.ts' }],
  ['Grep', { pattern: '../x', path: 'src', glob: '*.{ts,tsx}' }],
])

cases('arquivo fora bloqueia', 'block', [
  ['Read', { file_path: 'C:\\Windows\\win.ini' }],
  ['Read', { file_path: `${slashed}/../Misadventure_Backend_V3/README.md` }],
  ['Write', { file_path: `${slashed}_copia/x.ts` }],
  ['Edit', { file_path: '/c/Users/x/a.txt' }],
  ['Read', { file_path: '~/.gitconfig' }],
  ['Read', { file_path: '\\\\servidor\\pasta\\a.txt' }],
  ['Read', { file_path: '\\\\?\\C:\\Windows\\win.ini' }],
  ['NotebookEdit', { notebook_path: 'C:/x/a.ipynb' }],
  ['Glob', { pattern: '../**/*.ts' }],
  ['Glob', { pattern: 'C:/Users/**' }],
  ['Grep', { pattern: 'x', path: '..' }],
])

cases('segredo bloqueia', 'block', [
  ['Read', { file_path: join(root, '.env') }],
  ['Read', { file_path: join(root, '.ENV.Production.Local') }],
  ['Write', { file_path: join(root, 'certs', 'server.key') }],
  ['Grep', { pattern: 'VITE', glob: '.env*' }],
  ['Bash', 'cat .env.development'],
  ['Bash', 'cat .env*'],
  ['Bash', 'git show HEAD:.env.development'],
  ['Bash', 'cp .env.example .env'],
  ['Bash', `node -e "require('fs').readFileSync('.env')"`],
  ['PowerShell', 'Get-Content .env.development.local'],
])

cases('comando normal passa', 'pass', [
  ['Bash', 'npm run build'],
  ['Bash', 'VITE_USE_MOCKS=true npx playwright test tests/e2e/party'],
  ['Bash', 'npx vitest related --run src/main.tsx 2>&1 | tail -20'],
  ['Bash', 'npm run lint > /dev/null 2>&1'],
  ['Bash', 'git diff HEAD~1..HEAD -- src'],
  ['Bash', 'git switch -c feat/x'],
  ['Bash', 'cat ../package.json', join(root, 'src')],
  ['Bash', 'cd src && cat ../package.json'],
  ['Bash', `cd ${msys} && git status`],
  ['Bash', `cat "${slashed}/package.json"`],
  ['Bash', "awk '/^### REQ-107/{p=1} p' docs/SPEC-FRONTEND.md"],
  ['Bash', "sed -n '/^### 18.1/,/^### 18.2/p' docs/README.md"],
  ['Bash', `grep -rn "../../mocks/handlers" src`],
  ['Bash', 'curl -s http://localhost:3333/health'],
  ['Bash', 'rm src/tmp.ts'],
  ['Bash', 'cat .env.example'],
  ['Bash', 'node .claude/hooks/client-guard.mjs --all'],
  ['Bash', 'tasklist //FI "PID eq 1"'],
  ['Bash', "cat > docs/x.md <<'EOF'\n[a](../../fora.md) rm -rf /tmp\nEOF"],
  ['Bash', `git commit -m "$(cat <<'EOF'\nfix/texto ../a\n\nCorpo.\nEOF\n)"`],
  ['PowerShell', 'npm run test'],
  ['PowerShell', 'Get-ChildItem src -Recurse -Filter *.ts'],
  ['PowerShell', `Set-Location ${root}; git status`],
  ['PowerShell', 'Remove-Item src\\tmp.ts'],
])

cases('comando para fora bloqueia', 'block', [
  ['Bash', 'cat ../Misadventure_Backend_V3/README.md'],
  ['Bash', 'cd .. && ls'],
  ['Bash', 'cd src && cat ../../x'],
  ['Bash', 'ls /c/Users'],
  ['Bash', 'ls /tmp'],
  ['Bash', 'ls ~'],
  ['Bash', 'cat "$HOME/.gitconfig"'],
  ['Bash', 'echo x >../x.txt'],
  ['Bash', 'git -C ../Misadventure_Backend_V3 status'],
  ['Bash', 'npm --prefix=../Misadventure_Backend_V3 run build'],
  ['Bash', 'bash -c "cat ../x"'],
  ['Bash', 'echo "$(cat ../x)"'],
  ['Bash', `python - <<'EOF'\nopen('../x').read()\nEOF`],
  ['Bash', `node -e "require('fs').readdirSync('C:/Users')"`],
  ['Bash', 'ls', resolve(root, '..')],
  ['Monitor', 'tail -f ../x.log'],
  ['PowerShell', 'Get-Content ..\\Misadventure_Backend_V3\\README.md'],
  ['PowerShell', 'Get-ChildItem C:\\Users'],
  ['PowerShell', 'Get-ChildItem $env:USERPROFILE'],
  ['PowerShell', 'Set-Content -Path "D:\\outra pasta\\a.txt" -Value 1'],
])

const backend = 'git -C D:/Github/Misadventure_Backend_V3'

cases('leitura do último commit do backend passa', 'pass', [
  ['Bash', `${backend} log -1`],
  ['Bash', `${backend} branch --show-current`],
  ['Bash', `${backend} ls-tree -r --name-only HEAD`],
  ['PowerShell', `${backend} ls-tree -r --name-only HEAD content`],
  ['Bash', `${backend} show HEAD:package.json`],
  ['Bash', `${backend} show HEAD:.env.example`],
])

cases('o resto do backend continua bloqueado', 'block', [
  ['Read', { file_path: 'D:/Github/Misadventure_Backend_V3/package.json' }],
  ['Write', { file_path: 'D:/Github/Misadventure_Backend_V3/x.ts' }],
  ['Bash', 'cat D:/Github/Misadventure_Backend_V3/package.json'],
  ['Bash', `${backend} show HEAD:.env`],
  ['Bash', `${backend} show HEAD:config/server.key`],
  ['Bash', `${backend} show HEAD:../x`],
  ['Bash', `${backend} show HEAD~1:package.json`],
  ['Bash', `${backend} log -1 --output=x.txt`],
  ['Bash', `${backend} log -1 && ls ..`],
  ['Bash', `${backend} log -1\nls ..`],
  ['Bash', `${backend} log -1 > ../x.txt`],
  ['Bash', `${backend} status`],
  ['Bash', `${backend} switch main`],
  ['Bash', `${backend} commit -m x`],
  ['Bash', 'git -C D:/Github/Misadventure_Backend_V3_copia log -1'],
])

cases('comando perigoso bloqueia', 'block', [
  ['Bash', 'rm -rf dist'],
  ['Bash', 'rm -f a.txt'],
  ['Bash', 'rm dist --recursive'],
  ['Bash', 'npm test && rm -r dist'],
  ['Bash', 'find src -name "*.tmp" -delete'],
  ['Bash', 'npx rimraf dist'],
  ['Bash', 'cmd //c "rmdir /s /q dist"'],
  ['Bash', 'git push --force origin main'],
  ['Bash', 'git push origin +main'],
  ['Bash', 'git -c a=b push -f'],
  ['Bash', 'git reset --hard HEAD~1'],
  ['Bash', 'git clean -fd'],
  ['Bash', 'git config --global user.name x'],
  ['Bash', 'npm install -g vite'],
  ['Bash', 'npm i vite --global'],
  ['Bash', 'reg add HKCU\\Software\\X'],
  ['PowerShell', 'Remove-Item dist -Recurse -Force'],
  ['PowerShell', 'rm -r dist'],
  ['PowerShell', 'Get-ChildItem dist -Recurse | Remove-Item'],
  ['PowerShell', 'Start-Process powershell -Verb RunAs'],
  ['PowerShell', 'Set-ItemProperty HKCU:\\Software\\X -Name a -Value 1'],
  ['PowerShell', 'winget install x'],
])

cases('comando sensível pede aprovação', 'ask', [
  ['Bash', 'echo "{}" > .claude/settings.json'],
  ['Bash', 'sed -i s/a/b/ .claude/hooks/scope-guard.mjs'],
  ['PowerShell', 'Set-Content .claude\\settings.json "{}"'],
  ['Bash', 'git switch --discard-changes main'],
])

test('entrada inválida bloqueia', async () => {
  const r = await callHook('x')
  assert.equal(r.status, 2)
})

test('link dentro do projeto que aponta para fora bloqueia', async () => {
  const dir = join(root, 'test-results')
  const link = join(dir, 'scope-guard-link')
  mkdirSync(dir, { recursive: true })
  // Só cria o atalho (junction); a pasta de destino não é aberta nem alterada.
  symlinkSync(resolve(root, '..'), link, 'junction')
  try {
    assert.equal(await run('Read', { file_path: join(link, 'x.txt') }), 'block')
    assert.equal(
      await run('Bash', { command: 'ls test-results/scope-guard-link' }),
      'block',
    )
  } finally {
    rmdirSync(link)
  }
})
