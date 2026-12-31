import { execFile, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import {
  mkdtemp,
  mkdir,
  rm,
  readFile,
  writeFile,
  cp,
  lstat,
  access,
} from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { operate, checkOwner } from './test-env-policy.mjs'
import { COLLECTION, snapshot } from './test-env-content.mjs'

const FRONT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BACK = resolve(FRONT, '../Misadventure_Backend_V3')
const DIST = join(FRONT, 'test-env', 'dist')
const MIGRATIONS = 'src/infra/database/drizzle/migrations'
const PORT = 8090
const URL = 'http://127.0.0.1:' + PORT
const NAME = 'misadventures-teste'
const [DB, API, WEB, VOL] = ['db', 'api', 'web', 'content'].map(
  (k) => NAME + '-' + k,
)
const EDGE = NAME + '-ingress'
const LABEL = 'com.misadventures.disposable'
const exec = promisify(execFile)
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
async function run(command, args, options = {}) {
  const { stdout } = await exec(command, args, {
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  })
  return stdout.trim()
}
const docker = (...args) => run('docker', args)
const git = (repo, ...args) => run('git', ['-C', repo, ...args])
const exists = async (p) =>
  lstat(p).catch((e) => {
    if (e.code !== 'ENOENT') throw e
  })
const manifest = join(DIST, 'session.json')
async function session() {
  const parent = await lstat(dirname(DIST))
  if (parent.isSymbolicLink())
    throw Error('Caminho de distribuição redirecionado.')
  const stat = await exists(DIST)
  if (!stat) return
  if (!stat.isDirectory() || stat.isSymbolicLink())
    throw Error('Distribuição não reconhecida.')
  const s = JSON.parse(await readFile(manifest, 'utf8'))
  if (s.owner !== NAME || !/^[a-f0-9-]{36}$/.test(s.id))
    throw Error('Pasta de outra sessão.')
  return s
}
async function save(s) {
  await writeFile(manifest, JSON.stringify(s))
}

async function inspect(kind, name) {
  try {
    return JSON.parse(
      await docker(kind, 'inspect', '--format', '{{json .}}', name),
    )
  } catch (e) {
    if (
      !/no such (object|image|container|volume|network)|network .+ not found/i.test(
        e.stderr ?? '',
      )
    )
      throw e
  }
}
async function inventory(s) {
  const resources = []
  for (const [kind, name] of [
    ['container', DB],
    ['container', API],
    ['container', WEB],
    ['network', NAME],
    ['network', EDGE],
    ['volume', VOL],
    ['image', API + ':latest'],
    ['image', WEB + ':latest'],
  ]) {
    const info = await inspect(kind, name)
    if (!info) continue
    const owner = (info.Config?.Labels ?? info.Labels)?.[LABEL]
    checkOwner(s?.id, owner, name)
    resources.push({
      kind,
      name,
      active: !!(
        info.State?.Running ||
        info.State?.Restarting ||
        info.State?.Paused
      ),
    })
  }
  return resources
}
async function clean(s, resources) {
  if (!s) return
  if (s.builder) await dropBuilder(s)
  for (const { kind, name } of resources) {
    const info = await inspect(kind, name)
    if (!info) continue
    checkOwner(s.id, (info.Config?.Labels ?? info.Labels)?.[LABEL], name)
    if (kind === 'container') await docker('rm', '-f', '-v', name)
    else await docker(kind, 'rm', name)
  }
  if ((await inventory(s)).length) throw Error('Limpeza incompleta.')
  if ((await session())?.id !== s.id) throw Error('Sessão mudou.')
  await rm(DIST, { recursive: true, maxRetries: 3 })
}
async function dropBuilder(s) {
  if (s.builder !== NAME + '-' + s.id) throw Error('Construtor desconhecido.')
  const list = await docker('buildx', 'ls', '--format', '{{.Name}}')
  if (list.split(/\r?\n/).some((n) => n.replace(/\*$/, '') === s.builder))
    await docker('buildx', 'rm', '--force', s.builder)
  delete s.builder
  await save(s)
}

async function temporary(fn) {
  const folder = await mkdtemp(join(DIST, 'work-'))
  try {
    return await fn(folder)
  } finally {
    await rm(folder, { recursive: true, maxRetries: 4 })
  }
}
async function compile(repo, sha, part) {
  await temporary(async (folder) => {
    const archive = join(folder, 'source.tar')
    const cwd = join(folder, 'source')
    await mkdir(cwd)
    await git(
      repo,
      'archive',
      '--format=tar',
      '--output=' + archive,
      sha,
      '--',
      '.',
      ':(exclude).claude',
      ':(exclude)CLAUDE.md',
      ':(exclude)content',
      ':(exclude).env*',
    )
    await run('tar', ['-xf', archive, '-C', cwd])
    const npm = join(
      dirname(process.execPath),
      'node_modules/npm/bin/npm-cli.js',
    )
    const env = {
      ...Object.fromEntries(
        Object.entries(process.env).filter(
          ([k]) =>
            !/^VITE_|^(DATABASE_URL|CONTENT_DIR|PORT|CORS_ORIGIN|PUBLIC_ASSETS_URL)$/i.test(
              k,
            ),
        ),
      ),
      NODE_ENV: 'production',
      VITE_API_URL: '/api',
      VITE_USE_MOCKS: 'false',
      VITE_INCLUDE_LAB: 'true',
      npm_config_cache: join(folder, 'cache'),
    }
    await run(
      process.execPath,
      [npm, 'ci', '--include=dev', '--no-audit', '--no-fund'],
      { cwd, env },
    )
    await run(process.execPath, [npm, 'run', 'build'], { cwd, env })
    const dest = join(DIST, part)
    await cp(join(cwd, 'dist'), dest, { recursive: true })
    await access(
      join(dest, part === 'frontend' ? 'index.html' : 'infra/main.js'),
    )
  })
}
async function build(s) {
  for (const [repo, key] of [
    [FRONT, 'front'],
    [BACK, 'back'],
  ]) {
    s[key] = await git(repo, 'rev-parse', '--verify', 'HEAD')
    if (
      await git(
        repo,
        'status',
        '--porcelain',
        '--',
        '.',
        ':(exclude).claude',
        ':(exclude)CLAUDE.md',
      )
    )
      console.log('Alterações locais fora da build em ' + repo)
  }
  await mkdir(DIST)
  await save(s)
  await compile(FRONT, s.front, 'frontend')
  await compile(BACK, s.back, 'backend')
  s.complete = true
  await save(s)
  console.log(
    'Distribuições novas em ' + DIST + ' — ' + s.front + ' / ' + s.back,
  )
}
async function images(s, dir) {
  s.builder = NAME + '-' + s.id
  await save(s)
  await docker(
    'buildx',
    'create',
    '--driver',
    'docker-container',
    '--driver-opt',
    'restart-policy=no',
    '--name',
    s.builder,
  )
  try {
    for (const [part, tag] of [
      ['frontend', WEB],
      ['backend', API],
    ]) {
      const ctx = join(dir, part)
      await mkdir(ctx)
      await cp(join(DIST, part), join(ctx, 'dist'), { recursive: true })
      const fromCommit = async (repo, sha, file, out) =>
        writeFile(
          join(ctx, out),
          (
            await exec('git', ['-C', repo, 'show', sha + ':' + file], {
              encoding: 'buffer',
              maxBuffer: 16 * 1024 * 1024,
            })
          ).stdout,
        )
      await fromCommit(
        FRONT,
        s.front,
        part === 'frontend' ? 'test-env/Dockerfile' : 'test-env/Dockerfile.api',
        'Dockerfile',
      )
      if (part === 'frontend')
        await fromCommit(FRONT, s.front, 'test-env/nginx.conf', 'nginx.conf')
      else
        for (const file of ['package.json', 'package-lock.json'])
          await fromCommit(BACK, s.back, file, file)
      await docker(
        'buildx',
        'build',
        '--no-cache',
        '--builder',
        s.builder,
        '--load',
        '--label',
        LABEL + '=' + s.id,
        '-t',
        tag,
        ctx,
      )
    }
  } finally {
    await dropBuilder(s)
  }
}
async function start(s, dir) {
  const label = ['--label', LABEL + '=' + s.id]
  const common = ['--rm', ...label, '--network', NAME]
  await docker('network', 'create', '--internal', ...label, NAME)
  await docker('network', 'create', ...label, EDGE)
  await docker('volume', 'create', ...label, VOL)
  checkOwner(s.id, (await inspect('volume', VOL))?.Labels?.[LABEL], VOL)
  await docker(
    'create',
    ...common,
    '--name',
    DB,
    '--tmpfs',
    '/var/lib/postgresql/data',
    '-e',
    'POSTGRES_USER=docker',
    '-e',
    'POSTGRES_PASSWORD=docker',
    '-e',
    'POSTGRES_DB=misadventures',
    'postgres:17-alpine',
  )
  await sendCommit(BACK, s.back + ':' + MIGRATIONS, [
    'cp',
    '-',
    DB + ':/docker-entrypoint-initdb.d',
  ])
  await docker('start', DB)
  await waitFor(
    'Banco',
    60,
    async () =>
      (
        await docker(
          'exec',
          '-e',
          'PGPASSWORD=docker',
          DB,
          'psql',
          '-h',
          '127.0.0.1',
          '-U',
          'docker',
          '-d',
          'misadventures',
          '-Atc',
          'select count(*) from public.parties',
        )
      ).trim() === '0',
  )
  await docker(
    'run',
    '-d',
    ...common,
    '--name',
    API,
    '-v',
    VOL + ':/app/content',
    '-e',
    'PORT=3333',
    '-e',
    'CONTENT_DIR=/app/content',
    '-e',
    'DATABASE_URL=postgresql://docker:docker@' + DB + ':5432/misadventures',
    '-e',
    'LAB_ENABLED=true',
    '-e',
    'CORS_ORIGIN=' + URL,
    '-e',
    'PUBLIC_ASSETS_URL=' + URL + '/imagens',
    API,
    'sh',
    '-c',
    'until test -f /tmp/ready; do sleep 1; done; exec node dist/infra/main',
  )
  await docker('cp', join(dir, 'catalog') + '/.', API + ':/app/content')
  await docker(
    'exec',
    API,
    'node',
    'dist/infra/content/validate-content.cli.js',
    '/app/content',
  )
  await docker('exec', API, 'touch', '/tmp/ready')
  await checkPort()
  await docker(
    'create',
    '--rm',
    ...label,
    '--name',
    WEB,
    '--network',
    EDGE,
    '-p',
    '127.0.0.1:' + PORT + ':80',
    '-v',
    VOL + ':/app/content:ro',
    WEB,
  )
  await docker('network', 'connect', NAME, WEB)
  await docker('start', WEB)
  await waitFor(
    'API',
    90,
    async () =>
      (await fetch(URL + '/api/health', { signal: AbortSignal.timeout(3000) }))
        .ok,
  )
}

function sendCommit(repo, tree, dockerArgs) {
  return new Promise((done, fail) => {
    const source = spawn('git', ['-C', repo, 'archive', '--format=tar', tree])
    const target = spawn('docker', dockerArgs)
    let log = ''
    let pending = 2
    const failed = []
    const close = (name) => (code) => {
      if (code !== 0) failed.push(name)
      if (--pending > 0) return
      if (failed.length === 0) done()
      else fail(new Error(`Falhou: ${failed.join(' e ')}\n${log.slice(-4000)}`))
    }
    for (const stream of [source.stderr, target.stdout, target.stderr])
      stream.on('data', (chunk) => (log += chunk))
    // O Docker pode fechar a entrada antes do fim; o código de saída decide.
    target.stdin.on('error', () => {})
    source.on('error', fail)
    target.on('error', fail)
    source.on('close', close('git archive'))
    target.on('close', close(`docker ${dockerArgs[0]}`))
    source.stdout.pipe(target.stdin)
  })
}

async function checkDocker() {
  try {
    await run('docker', ['info', '--format', '{{.ServerVersion}}'], {
      timeout: 20_000,
    })
  } catch {
    throw new Error('O Docker não está respondendo. Abra o Docker Desktop.')
  }
}

/** Para se a porta estiver ocupada; não encerra nada nem troca de porta. */
async function checkPort() {
  const code = await new Promise((done) => {
    const server = createServer()
    server.once('error', (error) => done(error.code))
    server.listen(PORT, '127.0.0.1', () => server.close(() => done(null)))
  })
  if (!code) return
  if (code === 'EACCES')
    throw new Error(`A porta ${PORT} está reservada pelo Windows.`)
  const owner = await run('powershell', [
    '-NoProfile',
    '-Command',
    `(Get-NetTCPConnection -State Listen -LocalPort ${PORT} | ForEach-Object { (Get-Process -Id $_.OwningProcess).ProcessName } | Select-Object -Unique) -join ', '`,
  ]).catch(() => '')
  throw new Error(
    `A porta ${PORT} já está em uso por: ${owner || 'programa não identificado'}.`,
  )
}

async function waitFor(what, seconds, check) {
  const limit = Date.now() + seconds * 1000
  while (Date.now() < limit) {
    if (await check().catch(() => false)) return
    await sleep(1000)
  }
  throw new Error(`${what} não respondeu em ${seconds} s.`)
}

async function get(path) {
  const response = await fetch(`${URL}${path}`, {
    signal: AbortSignal.timeout(8000),
    redirect: 'error',
  })
  if (!response.ok) throw new Error(`${path} respondeu ${response.status}.`)
  return response.text()
}

/** Compara "1.205" com "1.202" por partes numéricas. */
function isNewer(a, b) {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number))
  return x[0] !== y[0] ? x[0] > y[0] : x[1] > y[1]
}

/** Falha se o jogo não abre; devolve os avisos que não impedem o teste. */
async function validate(front) {
  const warnings = []
  const binding = await docker('port', WEB, '80/tcp')
  if (binding !== '127.0.0.1:' + PORT) throw Error('Porta de teste inesperada.')
  const [page, editor, health, lab, collections, parties] = await Promise.all([
    get('/'),
    get('/lab/editor'),
    get('/api/health'),
    get('/api/lab/config'),
    get('/api/catalog/collections'),
    get('/api/parties?page=1&pageSize=25'),
  ])
  if (!page.includes('id="root"'))
    throw new Error('A página do jogo não abriu.')

  const contract = await git(FRONT, 'show', `${front}:docs/CONTRATO.md`)
  const frontVersion = contract.match(/Versão do contrato:\*\* (\d+\.\d+)/)?.[1]
  const backVersion = JSON.parse(health).contractVersion
  if (!frontVersion || isNewer(backVersion, frontVersion))
    warnings.push(
      `o backend está no contrato ${backVersion} e o front em ${frontVersion}: pode haver algo que o front ainda não aceita`,
    )

  const list = JSON.parse(collections)
  if (
    list.length !== 1 ||
    list[0].id !== COLLECTION ||
    JSON.parse(parties).total !== 0 ||
    !JSON.parse(lab) ||
    !backVersion
  )
    throw Error('API sem isolamento ou catálogo inválido.')
  const entry = page.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  if (
    !entry ||
    !/^\/assets\/[\w.-]+\.js$/.test(entry) ||
    !editor.includes(entry) ||
    (await get(entry)) !==
      (await readFile(join(DIST, 'frontend', entry), 'utf8'))
  )
    throw Error('Distribuição do jogo inválida.')
  const cards = await get(`/api/catalog/collections/${COLLECTION}/cards`)
  if (!Array.isArray(JSON.parse(cards)) || !JSON.parse(cards).length)
    throw Error('Catálogo vazio.')
  const images = [
    ...new Set(cards.match(new RegExp(`${URL}/imagens/[^"\\\\]+`, 'g'))),
  ]
  const missing = []
  for (let i = 0; i < images.length; i += 20)
    await Promise.all(
      images.slice(i, i + 20).map(async (image) => {
        const response = await fetch(image, {
          method: 'HEAD',
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
        })
        if (
          !response.ok ||
          !response.headers.get('content-type')?.startsWith('image/')
        )
          missing.push(image)
      }),
    )
  if (images.length === 0) throw Error('Nenhuma imagem.')
  if (missing.length)
    throw Error(`${missing.length} imagens não abriram, ex.: ${missing[0]}`)
  return { frontVersion, backVersion, images: images.length, warnings }
}

async function main(action) {
  if (!['on', 'off', 'update', 'restart', 'sweep'].includes(action))
    throw Error('Use on, off, restart, update ou sweep.')
  const lock = createServer((socket) => socket.destroy())
  await new Promise((ok, fail) =>
    lock
      .once('error', fail)
      .listen('\\\\.\\pipe\\misadventures-test-control', ok),
  )
  try {
    try {
      await checkDocker()
    } catch (e) {
      if (action === 'sweep') return
      throw e
    }
    let s = await session()
    const found = await inventory(s)
    const active = found.some((x) => x.active)
    if (action === 'sweep' && (!s || (s.mode === 'update' && s.complete)))
      return
    let result
    const handlers = {
      notice: () => console.log('Ambiente já ativo. Nada foi alterado.'),
      port: checkPort,
      clean: async () => {
        const current = await session()
        await clean(current, await inventory(current))
      },
      build: async () => {
        s = { owner: NAME, id: randomUUID(), mode: action }
        await build(s)
      },
      snapshot: async () => {
        await mkdir(join(DIST, 'catalog'))
        await snapshot(join(BACK, 'content'), join(DIST, 'catalog'))
      },
      launch: async () => {
        await temporary(async (dir) => {
          await images(s, dir)
        })
        await start(s, DIST)
        await rm(join(DIST, 'catalog'), { recursive: true })
      },
      verify: async () => {
        result = await validate(s.front)
      },
      url: () =>
        console.log(
          'Jogo verificado em ' +
            URL +
            ' — API ' +
            result.backVersion +
            ', ' +
            result.images +
            ' imagens. ' +
            result.warnings.join(' '),
        ),
    }
    await operate(action, active, (key) => handlers[key]())
    if (action === 'update' || action === 'off')
      console.log('Ambiente desligado.')
  } finally {
    lock.close()
  }
}
main(process.argv[2]).catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
