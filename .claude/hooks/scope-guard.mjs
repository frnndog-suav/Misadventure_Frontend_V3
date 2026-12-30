#!/usr/bin/env node
/**
 * Guarda de escopo (hook PreToolUse). Lê o JSON da chamada pelo stdin e:
 *   - bloqueia (exit 2) leitura e escrita fora da raiz do projeto;
 *   - bloqueia .env, chaves e credenciais (exceto .env.example);
 *   - bloqueia, nos comandos de terminal, caminhos claramente externos e as
 *     variantes de comandos destrutivos que as regras de settings.json não pegam;
 *   - pede aprovação para comandos que gravam em .claude/settings*.json e hooks.
 *
 * Em erro interno, bloqueia. A análise de comandos é por texto: reduz o risco,
 * mas não é um sandbox (um script pode montar o caminho em tempo de execução).
 * Testes: node --test .claude/hooks/scope-guard.test.mjs
 */
import { lstatSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = realpathSync.native(
  resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'),
)
const fold = (p) => (process.platform === 'win32' ? p.toLowerCase() : p)

class Block extends Error {}
const block = (message) => {
  throw new Block(message)
}

// ---------------------------------------------------------------- caminhos

/** Caminho absoluto real: resolve "..", links, nomes curtos e /d/ do Git Bash. */
function canonical(path, cwd) {
  let p = path.replace(/^[\\/]{2}[?.][\\/]/, '')
  if (/^~(?=[\\/]|$)/.test(p)) p = homedir() + p.slice(1)
  if (process.platform === 'win32')
    p = p.replace(/^\/([A-Za-z])(?=\/|$)/, '$1:/')
  let current = resolve(cwd, p)
  const rest = []
  for (;;) {
    let exists = true
    try {
      lstatSync(current)
    } catch {
      exists = false
    }
    // Link quebrado: realpath falha e a guarda bloqueia (catch geral).
    if (exists) return join(realpathSync.native(current), ...rest)
    const parent = dirname(current)
    if (parent === current) return join(current, ...rest)
    rest.unshift(basename(current))
    current = parent
  }
}

function isInside(path, cwd) {
  const full = fold(canonical(path, cwd))
  const root = fold(ROOT)
  return full === root || full.startsWith(root + sep)
}

const SECRET_NAMES = [
  /^\.env($|[.*?[{:])/,
  /\.env$/,
  /\.(pem|key|p12|pfx|crt|cer|der|jks|keystore|ppk)$/,
  /^id_(rsa|dsa|ecdsa|ed25519)/,
  /^(\.netrc|\.git-credentials|\.pgpass)$/,
  /^(credentials|secrets?)(\.(json|ya?ml|toml|ini|txt))?$/,
]

function isSecret(path) {
  const name = path
    .split(/[\\/]/)
    .pop()
    .toLowerCase()
    .replace(/[. ]+$/, '')
  return name !== '.env.example' && SECRET_NAMES.some((re) => re.test(name))
}

const outside = (path) =>
  block(
    `"${path}" fica fora da pasta do projeto (${ROOT}). Trabalhe só dentro dela; se a tarefa exigir algo de fora, pare e peça ao autor.`,
  )
const secret = (path) =>
  block(`"${path}" é arquivo de ambiente, chave ou credencial (só .env.example é liberado).`)

function checkPath(path, cwd) {
  if (!isInside(path, cwd)) outside(path)
  if (isSecret(path) || isSecret(canonical(path, cwd))) secret(path)
}

// ---------------------------------------------------------------- comandos

/** Divide o comando em segmentos (; | & parênteses, chaves) e palavras. */
function parse(command, isPowerShell) {
  const segments = []
  let words = []
  let word = null
  let quote = null
  const endWord = () => {
    if (word !== null) words.push(word)
    word = null
  }
  const endSegment = () => {
    endWord()
    if (words.length > 0) segments.push(words)
    words = []
  }
  const escape = isPowerShell ? '`' : '\\'
  for (let i = 0; i < command.length; i++) {
    const c = command[i]
    if (quote) {
      if (c === quote) quote = null
      else if (
        c === escape &&
        quote === '"' &&
        /["$`\\\n]/.test(command[i + 1] ?? '')
      )
        word += command[++i]
      else word += c
    } else if (c === '"' || c === "'") {
      quote = c
      word ??= ''
    } else if (c === escape && i + 1 < command.length) {
      const next = command[++i]
      if (next !== '\n' && next !== '\r') word = (word ?? '') + next
    } else if (/[;|&(){}\n`]/.test(c)) endSegment()
    else if (/[\s<>]/.test(c) || (isPowerShell && c === ',')) endWord()
    else word = (word ?? '') + c
  }
  endSegment()
  return segments
}

/**
 * Separa os textos embutidos (heredoc e here-string). Texto que só vai para
 * cat/tee é conteúdo de arquivo, não caminho; o dos interpretadores é código.
 */
function splitEmbedded(command) {
  const code = []
  const shell = command
    .replace(
      /^(.*)<<-?\s*(['"]?)(\w+)\2(.*)\n([\s\S]*?)(?:\n[ \t]*\3(?=\s|\)|$)|$(?![\s\S]))/gm,
      (_all, before, _q, _tag, after, body) => {
        if (!/\b(cat|tee)\b[^|;&]*$/.test(before) || /\|/.test(after))
          code.push(body)
        return `${before} ${after}\n`
      },
    )
    .replace(/@(['"])\r?\n[\s\S]*?\r?\n\1@/g, "''")
  return { shell, code }
}

const HOME_VARS =
  /\$\{?(HOME|OLDPWD|TMPDIR|TEMP|TMP|USERPROFILE|APPDATA|LOCALAPPDATA)\b|\$\{?env:(USERPROFILE|HOME|HOMEPATH|HOMEDRIVE|APPDATA|LOCALAPPDATA|TEMP|TMP|ProgramFiles|ProgramData|SystemRoot|SystemDrive|windir|PUBLIC|OneDrive)\b|%(USERPROFILE|HOMEPATH|HOMEDRIVE|APPDATA|LOCALAPPDATA|TEMP|TMP|ProgramFiles|ProgramData|SystemRoot|SystemDrive|windir|PUBLIC|OneDrive)%/i
const POSIX_ROOTS =
  /^\/(tmp|etc|usr|home|mnt|var|proc|root|opt|bin|sbin|cygdrive|ucrt64|mingw64)(\/|$)/
const DEV_OK = /^\/dev\/(null|zero|stdin|stdout|stderr|tty|fd\/\d+)$/

/** Textos com letra de unidade ou variável de pasta do usuário, em qualquer lugar. */
function checkRaw(text, cwd) {
  const variable = text.match(HOME_VARS)
  if (variable) outside(variable[0])
  for (const m of text.matchAll(
    /(?<![A-Za-z0-9])[A-Za-z]:[\\/][^\s"'`;|<>()&,]*/g,
  ))
    checkPath(m[0], cwd)
}

/** Confere uma palavra que pode ser caminho. */
function checkWord(word, cwd, isPowerShell) {
  const candidates = [word]
  for (const mark of ['=', ':']) {
    const at = word.indexOf(mark)
    if (at > 0) candidates.push(word.slice(at + 1))
  }
  for (const p of candidates) {
    if (!p || DEV_OK.test(p) || p.includes('\n')) continue
    if (isSecret(p)) secret(p)
    const external =
      /^~([\\/]|$)/.test(p) ||
      /^[A-Za-z]:$/.test(p) ||
      /^\\\\[\w.$?-]+\\[\w$]/.test(p) ||
      /^\/\/[\w.-]+\/\w/.test(p) ||
      (!isPowerShell && (POSIX_ROOTS.test(p) || /^\/dev(\/|$)/.test(p)))
    // "//host" depois de "http:" é URL, não pasta de rede.
    if (external && !(p !== word && p.startsWith('//'))) outside(p)
    if (
      (!isPowerShell && /^\/[A-Za-z](\/|$)/.test(p)) ||
      /^[A-Za-z]:[\\/]/.test(p) ||
      (/(^|[\\/])\.\.([\\/]|$)/.test(p) && !/^\w+:\/\//.test(word))
    )
      checkPath(p, cwd)
    else if (!/[\s*?"<>|]/.test(p) && !p.startsWith('-') && !p.startsWith('/')) {
      // Caminho relativo existente: um link pode apontar para fora.
      let exists = true
      try {
        lstatSync(resolve(cwd, p))
      } catch {
        exists = false
      }
      if (exists) checkPath(p, cwd)
    }
  }
}

const WRAPPERS =
  /^(command|builtin|exec|env|time|nice|nohup|stdbuf|xargs|do|then|else|if|while|until|!)$/
const INTERPRETERS = /^(node|python[\d.]*|py|perl|ruby|deno|bun|tsx)$/
const SHELLS = /^(bash|sh|zsh|dash|cmd|powershell|pwsh|eval|iex|invoke-expression)$/
const CHANGE_DIR = /^(cd|chdir|pushd|sl|set-location|push-location)$/
const DELETERS = /^(rm|rmdir|del|erase|rd|ri|remove-item)$/
const SYSTEM =
  /^(sudo|su|doas|gsudo|runas|reg|regedit|regsvr32|setx|netsh|bcdedit|schtasks|diskpart|dism|sfc|takeown|icacls|shutdown|powercfg|wsl|set-executionpolicy|(new|set|remove)-service|(stop|restart)-computer|(enable|disable)-windowsoptionalfeature|register-scheduledtask)$/

/** Tira variáveis e invólucros do começo e devolve [comando, argumentos]. */
function commandOf(words) {
  let i = 0
  while (i < words.length) {
    if (/^\w+=/.test(words[i]) || WRAPPERS.test(words[i])) i++
    else if (words[i] === 'timeout') i += 2
    else if (i > 0 && words[i - 1] === 'xargs' && words[i].startsWith('-')) i++
    else break
  }
  const name = (words[i] ?? '')
    .split(/[\\/]/)
    .pop()
    .toLowerCase()
    .replace(/\.(exe|cmd|bat|ps1)$/, '')
  return [name, words.slice(i + 1)]
}

const deletesHard = (arg) =>
  /^--(rec|for)/i.test(arg) ||
  /^-(?!-)(r(ec\w*)?|fo\w*)$/i.test(arg) ||
  /^-[a-z]*[rf][a-z]*$/i.test(arg.length <= 5 ? arg : '') ||
  /^\/{1,2}[sq]$/i.test(arg)

function checkDangerous(name, args, isPowerShell) {
  const has = (re) => args.some((a) => re.test(a))
  if (DELETERS.test(name) && args.some(deletesHard))
    block('exclusão recursiva ou forçada é proibida neste projeto.')
  if (name === 'rimraf' || (/^(npx|bunx)$/.test(name) && has(/^rimraf(@|$)/)))
    block('exclusão recursiva (rimraf) é proibida neste projeto.')
  if (
    name === 'find' &&
    (has(/^-delete$/) || (has(/^-(exec|ok)/) && has(/(^|\/)rm$/)))
  )
    block('exclusão em massa com find é proibida neste projeto.')

  if (name === 'git') {
    let i = 0
    while (args[i]?.startsWith('-')) i += /^-[Cc]$/.test(args[i]) ? 2 : 1
    const sub = args[i]
    const rest = args.slice(i + 1)
    const force = rest.some((a) => /^(--force|-[a-z]*f)/.test(a))
    if (sub === 'clean') block('git clean é proibido neste projeto.')
    if (sub === 'reset' && rest.some((a) => /^--h/.test(a)))
      block('git reset --hard é proibido neste projeto.')
    if (sub === 'push' && (force || rest.some((a) => a.startsWith('+'))))
      block('git push forçado é proibido neste projeto.')
    if (sub === 'config' && rest.some((a) => /^--(global|system)$/.test(a)))
      block('configuração global do git fica fora do projeto.')
    if (
      /^(switch|checkout)$/.test(sub) &&
      (force || rest.includes('--discard-changes'))
    )
      return 'troca de branch que descarta alterações locais.'
  }

  if (
    SYSTEM.test(name) ||
    (name === 'sc' && !isPowerShell) ||
    (/^(start-process|saps|start)$/.test(name) && has(/^runas$/i)) ||
    has(/^(HK(LM|CU|CR|U|CC):|HKEY_|Registry::)/i)
  )
    block('comando de administrador, registro ou sistema é proibido.')
  if (
    (/^(npm|pnpm|yarn|bun)$/.test(name) &&
      (has(/^(-g|--global|--location=global)$/) || args[0] === 'global')) ||
    /^(winget|choco|scoop)$/.test(name) ||
    (/^pip[\d.]*$/.test(name) && args.includes('install')) ||
    (/^(python[\d.]*|py)$/.test(name) &&
      args.includes('pip') &&
      args.includes('install'))
  )
    block('instalação global é proibida neste projeto.')
  return null
}

/** Código passado a node/python: confere cada texto entre aspas. */
function checkCode(code, cwd) {
  checkRaw(code, cwd)
  if (/rmtree\s*\(|\brm(dir)?(Sync)?\s*\([^)]*recursive/.test(code))
    block('exclusão recursiva por script é proibida neste projeto.')
  for (const m of code.matchAll(/(['"`])((?:(?!\1)[^\s\\]|\\.)+)\1/g))
    checkWord(m[2], cwd, true)
}

/** Analisa um comando. Devolve o motivo quando ele precisa de aprovação. */
function checkCommand(command, startCwd, isPowerShell, depth = 0) {
  if (depth > 5) block('comando aninhado demais para conferir.')
  let cwd = startCwd
  let reason = null
  const { shell, code } = splitEmbedded(command)
  checkRaw(shell, cwd)
  for (const text of code) checkCode(text, cwd)
  if (
    /\[(System\.)?(IO\.)?Directory\]::Delete|SetEnvironmentVariable\([^)]*(Machine|User)/i.test(
      shell,
    )
  )
    block('exclusão de pasta ou variável de sistema por .NET é proibida.')

  const segments = parse(shell, isPowerShell)
  const recursiveList = segments.some(
    (words) =>
      /^(get-childitem|gci|ls|dir)$/i.test(words[0]) &&
      words.some((w) => /^-r/i.test(w)),
  )
  for (const words of segments) {
    const [name, args] = commandOf(words)
    reason ??= checkDangerous(name, args, isPowerShell)
    if (isPowerShell && recursiveList && DELETERS.test(name))
      block('exclusão recursiva é proibida neste projeto.')
    if (
      !isPowerShell &&
      /^(ls|cd|find|du|tree|cat|cp|mv|rm|grep|rg)$/.test(name) &&
      args.includes('/')
    )
      outside('/')
    if (!isPowerShell && name === 'cd' && args.length === 0) outside('~')

    // O padrão de busca do grep não é caminho.
    let skip = -1
    if (
      /^([ef]?grep|rg|select-string|sls)$/.test(name) &&
      !args.some((a) => /^(-[a-z]*[ef]|--(file|regexp))/.test(a))
    )
      skip = args.findIndex((a) => !a.startsWith('-'))
    const slashIsFlag = /^(cmd|tasklist|taskkill|findstr|where)$/.test(name)
    for (const w of words)
      if (
        !(skip >= 0 && w === args[skip]) &&
        !(slashIsFlag && /^\/{1,2}\w+$/.test(w))
      )
        checkWord(w, cwd, isPowerShell)

    // Comandos dentro de textos: bash -c "...", powershell -Command "...", "$(...)".
    for (const w of args) {
      if (SHELLS.test(name) && /\s/.test(w))
        reason ??= checkCommand(
          w,
          cwd,
          /^(powershell|pwsh|iex|invoke-expression)$/.test(name),
          depth + 1,
        )
      else if (INTERPRETERS.test(name) && /[\s(]/.test(w)) checkCode(w, cwd)
      else {
        const inner = w.match(/\$\(([\s\S]+)\)/)
        if (inner)
          reason ??= checkCommand(inner[1], cwd, isPowerShell, depth + 1)
      }
    }

    if (CHANGE_DIR.test(name)) {
      const target = args.find((a) => !/^[-/]/.test(a) || /^\/\w\//.test(a))
      if (target) cwd = canonical(target, cwd)
    }
  }

  if (
    /\.claude[\\/]+(settings|hooks)/i.test(shell) &&
    (/>(?!\s*(&|\/dev\/null|\$null))/.test(shell) ||
      /\b(sed\s+(-\w+\s+)*-i|tee|cp|mv|rm|del|touch|truncate|install|(set|add|clear)-content|out-file|(copy|move|remove|rename|new)-item)\b/i.test(
        shell,
      ))
  )
    reason ??= 'o comando pode alterar a configuração do próprio Claude.'
  return reason
}

// ----------------------------------------------- exceção: commit do backend

/**
 * Única leitura liberada fora da raiz (autor, 2026-12-30, ambiente de teste):
 * o último commit do backend, pelo git. O comando inteiro precisa casar com uma
 * destas formas; encadear, redirecionar ou acrescentar opções cai na regra geral.
 */
const BACKEND_READ =
  /^git -C D:\/Github\/Misadventure_Backend_V3 (?:log -1|branch --show-current|ls-tree -r --name-only HEAD(?: [\w@][\w.\/@-]*)?|show HEAD:([\w.@][\w.\/@-]*))$/

function isBackendCommitRead(command) {
  const match = command.match(BACKEND_READ)
  if (!match || command.includes('..')) return false
  if (match[1] && isSecret(match[1])) secret(match[1])
  return true
}

// ---------------------------------------------------------------- entrada

function checkCall({ tool_name: tool, tool_input: input = {}, cwd = ROOT }) {
  if (typeof input.command === 'string') {
    if (!isInside('.', cwd)) outside(cwd)
    if (isBackendCommitRead(input.command)) return null
    return checkCommand(input.command, cwd, tool === 'PowerShell')
  }
  for (const key of ['file_path', 'notebook_path', 'path', 'filePath'])
    if (typeof input[key] === 'string') checkPath(input[key], cwd)
  // Glob e Grep: o próprio filtro pode sair da raiz ou apontar para um .env.
  const pattern = tool === 'Glob' ? input.pattern : input.glob
  if (typeof pattern === 'string') {
    const base = resolve(cwd, input.path ?? '.')
    checkPath(pattern.split(/[*?[{]/)[0] || '.', base)
    if (tool === 'Grep' && isSecret(pattern)) secret(pattern)
  }
  if (!input.path && /^(Glob|Grep)$/.test(tool)) checkPath('.', cwd)
  return null
}

try {
  let raw = ''
  for await (const chunk of process.stdin) raw += chunk
  const reason = checkCall(JSON.parse(raw))
  if (reason)
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: `Guarda de escopo: ${reason}`,
        },
      }),
    )
} catch (error) {
  const detail =
    error instanceof Block
      ? error.message
      : `não consegui conferir a chamada (${error.message}).`
  process.stderr.write(`Guarda de escopo: bloqueado. ${detail}\n`)
  process.exitCode = 2
}
