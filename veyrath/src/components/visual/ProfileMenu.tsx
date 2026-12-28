import { useState } from 'react'
import type { LocalProfile, ProfileStorage } from '../../profiles/storage'
import { MAX_AVATAR_BYTES, readProfileAvatar, saveProfileAvatar } from '../../profiles/avatar'

export interface ProfileMenuProps {
  active: LocalProfile
  profiles: readonly LocalProfile[]
  error: string
  storage?: ProfileStorage
  onSelect: (id: string) => void
  onCreate: (name: string) => void
  onRename: (name: string) => void
}
export function ProfileMenu({ active, profiles, error, storage, onSelect, onCreate, onRename, onSettings }: ProfileMenuProps & { onSettings: () => void }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [rename, setRename] = useState(active.name)
  const [avatar, setAvatar] = useState(() => { try { return storage ? readProfileAvatar(storage) : null } catch { return null } })
  const [avatarError, setAvatarError] = useState('')
  function chooseAvatar(file: File | undefined) {
    if (!file || !storage) return
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > MAX_AVATAR_BYTES || file.size === 0) {
      setAvatarError('Escolha uma imagem PNG, JPEG ou WebP de até 1 MB.'); return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        if (typeof reader.result !== 'string') throw new Error('Não foi possível ler a imagem.')
        saveProfileAvatar(storage, reader.result)
        setAvatar(reader.result)
        setAvatarError('')
      } catch { setAvatarError('Não foi possível salvar a imagem neste navegador.') }
    }
    reader.onerror = () => setAvatarError('Não foi possível ler a imagem.')
    reader.readAsDataURL(file)
  }
  return <div className="vx-profile-wrap">
    <div className="vx-profile-bar" aria-label="Perfil local e recursos">
      <button className="vx-profile-toggle" aria-expanded={open} aria-controls="local-profiles" onClick={() => setOpen(value => !value)}>
        <span className="vx-profile-emblem" aria-hidden="true">{avatar ? <img src={avatar} alt=""/> : '✦'}</span><span className="vx-profile-name"><strong>{active.name}</strong><small>Nível — · Perfil local ▾</small></span>
      </button>
      <span className="vx-profile-resource vx-profile-essence"><b>{active.essence.toLocaleString('pt-BR')}</b><small>Essence</small></span>
      <span className="vx-profile-resource vx-profile-resonance"><b>{active.resonance.toLocaleString('pt-BR')}</b><small>Resonance</small></span>
      <button className="vx-profile-settings" aria-label="Abrir configurações" title="Configurações" onClick={onSettings}>⚙</button>
      <span className="vx-profile-local" title="Perfil neste dispositivo">Local</span>
    </div>
    {open && <section id="local-profiles" className="vx-profile-panel" aria-label="Gerenciar perfis locais">
      <h2>Perfis locais</h2><p>Os decks e as configurações ficam neste navegador.</p>
      <label>Perfil ativo<select aria-label="Selecionar perfil" value={active.id} onChange={event => onSelect(event.target.value)}>{profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></label>
      {storage && <label>Imagem do perfil<input type="file" aria-label="Imagem do perfil" accept="image/png,image/jpeg,image/webp" onChange={event => { chooseAvatar(event.target.files?.[0]); event.target.value = '' }}/><small>PNG, JPEG ou WebP, até 1 MB. Salva apenas neste navegador.</small></label>}
      <p>Nível e progresso ainda não estão disponíveis.</p>
      <form onSubmit={event => { event.preventDefault(); if(name.trim()) onCreate(name) }}><label>Novo perfil<input aria-label="Nome do novo perfil" value={name} maxLength={40} required onChange={event => setName(event.target.value)}/></label><button type="submit">Criar perfil</button></form>
      <form onSubmit={event => { event.preventDefault(); if(rename.trim()) onRename(rename) }}><label>Renomear perfil<input aria-label="Nome do perfil ativo" value={rename} maxLength={40} required onChange={event => setRename(event.target.value)}/></label><button type="submit">Salvar nome</button></form>
      {error && <p className="vx-profile-error" role="alert">{error}</p>}
      {avatarError && <p className="vx-profile-error" role="alert">{avatarError}</p>}
    </section>}
    {!open && error && <p className="vx-profile-error" role="alert">{error}</p>}
  </div>
}
