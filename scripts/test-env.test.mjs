import test from 'node:test'
import assert from 'node:assert/strict'
import { operate, checkOwner } from './test-env-policy.mjs'

for (const [action, active, expected] of [
  ['on', true, 'notice'],
  ['on', false, 'port clean build snapshot launch verify url'],
  ['off', true, 'clean'],
  ['sweep', true, ''],
  ['sweep', false, 'clean'],
  ['update', true, 'clean build'],
  ['update', false, 'clean build'],
  ['restart', true, 'clean port build snapshot launch verify url'],
])
  test(action + ' active=' + active, async () => {
    const calls = []
    await operate(action, active, async (step) => calls.push(step))
    assert.equal(calls.join(' '), expected)
  })
for (const failure of ['port', 'build', 'snapshot', 'launch', 'verify'])
  test('failure ' + failure, async () => {
    const calls = []
    await assert.rejects(
      operate('on', false, async (step) => {
        calls.push(step)
        if (step === failure) throw Error(step)
      }),
    )
    assert.equal(calls.includes('url'), false)
    assert.equal(calls.at(-1), failure === 'port' ? 'port' : 'clean')
  })

import {
  mkdtemp,
  readFile,
  writeFile,
  readdir,
  mkdir,
  rm,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { snapshot, COLLECTION } from './test-env-content.mjs'

test('update then on always rebuilds twice, then second on leaves saves alone', async () => {
  const events = []
  let active = false
  for (const command of ['update', 'on', 'on', 'restart', 'off']) {
    await operate(command, active, async (step) => {
      events.push(step)
      if (step === 'clean') active = false
      if (step === 'launch') active = true
    })
    if (command === 'update') assert.equal(active, false)
  }
  assert.equal(events.filter((x) => x === 'build').length, 3)
  assert.equal(events.filter((x) => x === 'snapshot').length, 2)
  assert.equal(events.filter((x) => x === 'notice').length, 1)
  assert.equal(active, false)
})
test('unknown action cannot change state', async () => {
  const steps = []
  await assert.rejects(operate('other', true, (x) => steps.push(x)))
  assert.deepEqual(steps, [])
})
test('separate fresh snapshots leave the editor and unrelated collection alone', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'catalog-test-'))
  t.after(() => rm(dir, { recursive: true }))
  const source = join(dir, 'source')
  for (const name of ['base', COLLECTION, 'other'])
    await mkdir(join(source, name), { recursive: true })
  const put = (name, data) =>
    writeFile(join(source, name + '.json'), JSON.stringify(data))
  for (const name of ['avatars', 'assets', 'base/attribute', 'base/class'])
    await put(name, [])
  await put('other/collection', { name: 'unrelated' })
  await put('abilities', [
    { ability: { id: 'kept' } },
    { ability: { id: 'unrelated' } },
  ])
  await put(COLLECTION + '/dimension', [{ abilityIds: ['kept'] }])
  for (const name of ['first', 'next']) {
    await put(COLLECTION + '/collection', { name })
    const out = join(dir, name)
    await snapshot(source, out)
    assert.deepEqual(
      (await readdir(out, { withFileTypes: true }))
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort(),
      [COLLECTION, 'assets'],
    )
    assert.equal(
      JSON.parse(await readFile(join(out, 'abilities.json'))).length,
      1,
    )
    const file = join(COLLECTION, 'collection.json')
    assert.equal(JSON.parse(await readFile(join(out, file))).name, name)
    await writeFile(join(out, file), '{}')
    assert.equal(JSON.parse(await readFile(join(source, file))).name, name)
  }
})

test('same name is insufficient for cleanup', () => {
  for (const [session, owner] of [
    [undefined, undefined],
    ['owned', undefined],
    ['owned', 'other'],
  ])
    assert.throws(() => checkOwner(session, owner, 'misadventures-teste-db'))
  assert.doesNotThrow(() =>
    checkOwner('owned', 'owned', 'misadventures-teste-db'),
  )
})
test('interrupted restart never starts after port collision', async () => {
  const steps = []
  await assert.rejects(
    operate('restart', true, async (name) => {
      steps.push(name)
      if (name === 'port') throw Error('busy')
    }),
  )
  assert.deepEqual(steps, ['clean', 'port'])
})
