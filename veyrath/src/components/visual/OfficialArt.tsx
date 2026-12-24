import { useState } from 'react'
import { OFFICIAL_ICON_FALLBACK, OFFICIAL_VISUAL_ART, type OfficialIconName } from '../../visual/artwork'

export function OfficialIcon({ name, className = '' }: { name: OfficialIconName; className?: string }) {
  const source = OFFICIAL_VISUAL_ART.icons[name]
  const [failedSource, setFailedSource] = useState<string>()
  return <span className={'vx-official-icon ' + className} data-icon={name} aria-hidden="true">
    {failedSource === source
      ? <span className="vx-official-icon-fallback">{OFFICIAL_ICON_FALLBACK[name]}</span>
      : <img src={source} alt="" onError={() => setFailedSource(source)}/>}
  </span>
}
