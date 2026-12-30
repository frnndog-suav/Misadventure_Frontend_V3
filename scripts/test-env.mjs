// Ambiente de teste descartável no Docker (spec D-211).
//   npm run test-env:on      gera as builds do último commit dos dois projetos e sobe do zero
//   npm run test-env:off     apaga tudo do ambiente
//   npm run test-env:sweep   apaga só a sobra de um ambiente que já parou (PC reiniciado)
// Do backend, só lê o último commit, pelo git. Só mexe no que tem o nome NAME.
import { execFile, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { cpus } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const FRONT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BACK = 'D:/Github/Misadventure_Backend_V3'
const MIGRATIONS = 'src/infra/database/drizzle/migrations'
const COLLECTION = '123-123-123'
const PORT = 8090
const URL = `http://localhost:${PORT}`

const NAME = 'misadventures-teste'
const [DB, API, WEB] = ['db', 'api', 'web'].map((part) => `${NAME}-${part}`)

const exec = promisify(execFile)
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/** Roda um comando e devolve a saída; falha com a mensagem dele. */
async function run(command, args, options = {}) {
  const { stdout } = await exec(command, args, {
    maxBuffer: 64 * 1024 * 1024,
    windowsHide: true,
    ...options,
  })
  return stdout.trim()
}
const docker = (...args) => run('docker', args)
const git = (repo, ...args) => run('git', ['-C', repo, ...args])

/** Envia o conteúdo de um commit direto para o Docker, sem pasta no PC. */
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

// -------------------------------------------------------------- o que existe

/** Tudo no Docker que tem o nome do ambiente, por tipo. */
async function inventory() {
  const lists = await Promise.all([
    docker('ps', '-a', '--format', '{{.Names}}'),
    docker('image', 'ls', '--format', '{{.Repository}}:{{.Tag}}'),
    docker('network', 'ls', '--format', '{{.Name}}'),
    docker('volume', 'ls', '--format', '{{.Name}}'),
    docker('buildx', 'ls', '--format', '{{.Name}}'),
  ])
  const [containers, images, networks, volumes, builders] = lists.map(
    (text) => [
      ...new Set(
        text
          .split('\n')
          .map((line) => line.trim().replace(/\*$/, ''))
          .filter((line) => line.includes(NAME)),
      ),
    ],
  )
  return { containers, images, networks, volumes, builders }
}

const isEmpty = (found) => Object.values(found).every((list) => !list.length)

async function remove() {
  const before = await inventory()
  if (isEmpty(before)) return false
  const own = before.containers.filter((name) => [DB, API, WEB].includes(name))
  // -v leva junto o volume com as cartas editadas.
  if (own.length) await docker('rm', '-f', '-v', ...own)
  if (before.builders.includes(NAME))
    await docker('buildx', 'rm', '--force', NAME)
  if (before.networks.includes(NAME)) await docker('network', 'rm', NAME)
  const images = before.images.filter((image) =>
    [`${API}:latest`, `${WEB}:latest`].includes(image),
  )
  if (images.length) await docker('image', 'rm', '-f', ...images)

  const left = await inventory()
  if (!isEmpty(left))
    throw new Error(`Ainda sobrou algo do ambiente: ${JSON.stringify(left)}`)
  return true
}

// --------------------------------------------------------------------- ligar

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

async function build(front, back) {
  // Metade dos processadores, para não travar o que estiver rodando no PC.
  const quota = Math.max(1, Math.floor(cpus().length / 2)) * 100_000
  await docker(
    'buildx',
    'create',
    '--name',
    NAME,
    '--driver',
    'docker-container',
    '--driver-opt',
    'restart-policy=no',
    '--driver-opt',
    'cpu-period=100000',
    '--driver-opt',
    `cpu-quota=${quota}`,
    '--bootstrap',
  )
  const args = (tag, file) => [
    'buildx',
    'build',
    '--builder',
    NAME,
    '--load',
    '--progress',
    'plain',
    '-t',
    tag,
    '-f',
    file,
    '-',
  ]
  await Promise.all([
    sendCommit(BACK, back, args(API, 'Dockerfile')),
    sendCommit(FRONT, front, args(WEB, 'test-env/Dockerfile')),
  ])
}

async function start(back) {
  await docker('network', 'create', NAME)

  // Banco vazio e na memória. As tabelas saem das migrações do próprio commit.
  await docker(
    'create',
    '--rm',
    '--name',
    DB,
    '--network',
    NAME,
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
  await sendCommit(BACK, `${back}:${MIGRATIONS}`, [
    'cp',
    '-',
    `${DB}:/docker-entrypoint-initdb.d`,
  ])
  await docker('start', DB)
  // O cache de build some já aqui: ligar de novo sempre parte do zero.
  await docker('buildx', 'rm', '--force', NAME)
  // Só depois das migrações o banco aceita conexão pela rede.
  await waitFor('O banco', 60, () =>
    docker('exec', DB, 'pg_isready', '-h', '127.0.0.1', '-U', 'docker'),
  )

  await docker(
    'run',
    '-d',
    '--rm',
    '--name',
    API,
    '--network',
    NAME,
    '-v',
    '/app/content',
    '-e',
    'PORT=3333',
    '-e',
    `DATABASE_URL=postgresql://docker:docker@${DB}:5432/misadventures`,
    '-e',
    'LAB_ENABLED=true',
    '-e',
    `CORS_ORIGIN=${URL}`,
    '-e',
    `PUBLIC_ASSETS_URL=${URL}/imagens`,
    API,
  )
  await docker(
    'run',
    '-d',
    '--rm',
    '--name',
    WEB,
    '--network',
    NAME,
    '--volumes-from',
    `${API}:ro`,
    '-p',
    `127.0.0.1:${PORT}:80`,
    WEB,
  )
  await waitFor(
    'O backend',
    90,
    async () => (await fetch(`${URL}/api/health`)).ok,
  )
}

// ------------------------------------------------------------------- validar

async function get(path) {
  const response = await fetch(`${URL}${path}`)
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
  const [page, , health, , collections] = await Promise.all([
    get('/'),
    get('/lab/editor'),
    get('/api/health'),
    get('/api/lab/config'),
    get('/api/catalog/collections'),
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

  if (!collections.includes(`"${COLLECTION}"`)) {
    warnings.push(`a coleção ${COLLECTION} não apareceu no catálogo`)
    return { frontVersion, backVersion, images: 0, warnings }
  }
  const cards = await get(`/api/catalog/collections/${COLLECTION}/cards`)
  const images = [
    ...new Set(cards.match(new RegExp(`${URL}/imagens/[^"\\\\]+`, 'g'))),
  ]
  const missing = []
  for (let i = 0; i < images.length; i += 20)
    await Promise.all(
      images.slice(i, i + 20).map(async (image) => {
        const response = await fetch(image, { method: 'HEAD' })
        if (!response.ok) missing.push(image)
      }),
    )
  if (images.length === 0) warnings.push('nenhuma carta da coleção tem imagem')
  if (missing.length)
    warnings.push(`${missing.length} imagens não abriram, ex.: ${missing[0]}`)
  return { frontVersion, backVersion, images: images.length, warnings }
}

// ------------------------------------------------------------------ comandos

async function on() {
  await checkDocker()
  const [front, back] = await Promise.all([
    git(FRONT, 'rev-parse', 'HEAD'),
    git(BACK, 'rev-parse', 'HEAD'),
  ])
  if (await remove()) console.log('Ambiente anterior apagado.')
  await checkPort()

  try {
    console.log('Gerando as builds do último commit…')
    await build(front, back)
    console.log('Subindo o ambiente…')
    await start(back)
    const result = await validate(front)
    const [frontLog, backLog] = await Promise.all([
      git(FRONT, 'log', '-1', '--format=%h %s', front),
      git(BACK, 'log', '-1', '--format=%h %s', back),
    ])
    console.log(`\nAmbiente de teste ligado: ${URL}`)
    console.log(`Front: ${frontLog} (contrato ${result.frontVersion})`)
    console.log(`Backend: ${backLog} (contrato ${result.backVersion})`)
    console.log(`Imagens da coleção conferidas: ${result.images}`)
    for (const warning of result.warnings) console.log(`Aviso: ${warning}`)
  } catch (error) {
    for (const name of [DB, API, WEB]) {
      const log = await exec('docker', ['logs', '--tail', '30', name]).catch(
        () => null,
      )
      if (log) console.error(`--- ${name}\n${log.stdout}${log.stderr}`)
    }
    // Um ambiente pela metade não fica para trás.
    await remove()
    throw error
  }
}

async function off() {
  await checkDocker()
  console.log(
    (await remove())
      ? 'Ambiente de teste apagado. Nada sobrou no Docker.'
      : 'O ambiente de teste já não existia.',
  )
}

/** Não toca num ambiente ligado nem numa build em andamento. */
async function sweep() {
  try {
    await checkDocker()
  } catch {
    return
  }
  const running = await docker('ps', '--format', '{{.Names}}')
  if (running.includes(NAME)) return
  if (await remove()) console.log('Sobra do ambiente de teste apagada.')
}

const command = { on, off, sweep }[process.argv[2]]
if (!command) {
  console.error('Uso: node scripts/test-env.mjs on | off | sweep')
  process.exit(1)
}
try {
  await command()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
