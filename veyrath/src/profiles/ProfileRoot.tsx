import { useMemo, useState } from 'react'
import { AudioRoot } from '../audio/AudioRoot'
import GameShell from '../GameShell'
import { createProfile, loadProfiles, profileStorage, renameProfile, rewardDuel, saveProfiles, selectProfile } from './storage'
import type { ProfileRegistry } from './storage'

export function ProfileRoot() {
  const [loaded] = useState(() => {
    try { return { registry: loadProfiles(window.localStorage), error: '' } }
    catch (error) { return { registry: null, error: 'Não foi possível carregar os perfis. Os dados existentes foram preservados. ' + String(error) } }
  })
  const [registry, setRegistry] = useState<ProfileRegistry | null>(loaded.registry)
  const [error, setError] = useState(loaded.error)
  const active = registry?.profiles.find(profile => profile.id === registry.activeId)
  const storage = useMemo(() => active ? profileStorage(window.localStorage, active.id) : undefined, [active?.id])
  function commit(next: ProfileRegistry) {
    try {
      const current = loadProfiles(window.localStorage)
      if (JSON.stringify(current) !== JSON.stringify(registry)) throw new Error('Perfis alterados em outra aba. Recarregue a página.')
      setRegistry(saveProfiles(window.localStorage, next))
      setError('')
    } catch (failure) { setError('Não foi possível salvar o perfil. ' + String(failure)) }
  }
  if (!registry || !active || !storage) return <main className="profile-fatal" role="alert"><h1>Perfis locais indisponíveis</h1><p>{error}</p><p>Os dados existentes permanecem no navegador. Verifique o armazenamento e recarregue a página.</p></main>
  return <AudioRoot key={active.id} storage={storage}><GameShell key={active.id} storage={storage} onDuelReward={(duelId, amount) => {
    try {
      const current = loadProfiles(window.localStorage)
      const next = rewardDuel(current, active.id, duelId, amount)
      setRegistry(saveProfiles(window.localStorage, next))
      setError('')
      return true
    } catch (failure) { setError('Não foi possível salvar a recompensa. '+String(failure)); return false }
  }} profileMenu={{
    active, profiles: registry.profiles, error, storage,
    onSelect: id => { try { commit(selectProfile(registry, id)) } catch (failure) { setError(String(failure)) } },
    onCreate: name => { try { commit(createProfile(registry, crypto.randomUUID(), name)) } catch (failure) { setError('Não foi possível criar o perfil. ' + String(failure)) } },
    onRename: name => { try { commit(renameProfile(registry, active.id, name)) } catch (failure) { setError('Não foi possível renomear o perfil. ' + String(failure)) } },
  }}/></AudioRoot>
}
