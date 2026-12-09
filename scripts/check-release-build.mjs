// REQ-05 / D-07: o build de release não contém código de src/lab/ nem a rota /lab.
// Uso: npm run test:build (gera o build e roda esta busca no dist/).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIST = 'dist'
// Marcas de src/lab/: os títulos das telas (laboratório e editor, REQ-18) e o
// caminho da rota.
const MARKS = [
  'Editor de conteúdo',
  'Editor de conte\\u00fado',
  'Laboratório',
  'Laborat\u00f3rio',
  '"/lab"',
  "'/lab'",
  'src/lab/',
  '/lab/configuracoes',
  '/lab/ferramentas/doacao',
  'Menu do laborat\u00f3rio',
  'Modais de efeitos e habilidades',
]

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? files(p) : [p]
  })
}

// O chunk das regras (REQ-226, D-116) é o texto do README, que cita o
// laboratório e o editor como parte do jogo; não é código de src/lab/.
const RULES_CHUNK = /RulesBody-[\w-]+\.js$/

const found = []
for (const file of files(DIST).filter(
  (f) => /\.(js|html|css)$/.test(f) && !RULES_CHUNK.test(f),
)) {
  const text = readFileSync(file, 'utf8')
  for (const mark of MARKS)
    if (text.includes(mark)) found.push(`${file}: ${mark}`)
}

if (found.length > 0) {
  console.error('REQ-05 falhou: o build de release contém o laboratório:')
  for (const f of found) console.error(`  ${f}`)
  process.exit(1)
}
console.log('REQ-05 ok: o build de release não contém o laboratório.')
