// Only a direct voice/chat request authorizes a command. Sweep handles stopped leftovers.
export async function operate(action, active, step) {
  if (!['on', 'off', 'restart', 'update', 'sweep'].includes(action))
    throw Error('Comando inválido.')
  if (action === 'sweep' && active) return
  if (action === 'on' && active) return step('notice')
  if (action === 'on') await step('port')
  await step('clean')
  if (action === 'off' || action === 'sweep') return
  if (action === 'restart') await step('port')
  try {
    await step('build')
    if (action === 'update') return
    for (const name of ['snapshot', 'launch', 'verify', 'url']) await step(name)
  } catch (error) {
    await step('clean')
    throw error
  }
}

export function checkOwner(session, owner, name) {
  if (!session || session !== owner)
    throw Error(
      'Nome ocupado por recurso alheio. Operação interrompida: ' + name,
    )
}
