import arenaBackground from '../art/Arenas/Sanctuary of the Great Fracture..webp'
import menuBackground from '../art/Backgrounds/Portal of the Great Fracture..webp'
import menuBrand from '../art/Branding/VEYRATH.webp'
import convergenceIcon from '../assets/official-icons/convergence.webp'
import essenceIcon from '../assets/official-icons/essence.webp'
import resonanceIcon from '../assets/official-icons/resonance.webp'
import ruinsIcon from '../assets/official-icons/ruins.webp'
import vitalCoreIcon from '../assets/official-icons/vital-core.webp'
import voidIcon from '../assets/official-icons/void.webp'

export const OFFICIAL_VISUAL_ART = Object.freeze({
  menu: Object.freeze({ background: menuBackground, brand: menuBrand }),
  arena: arenaBackground,
  icons: Object.freeze({
    convergence: convergenceIcon,
    essence: essenceIcon,
    resonance: resonanceIcon,
    ruins: ruinsIcon,
    vitalCore: vitalCoreIcon,
    void: voidIcon,
  }),
})

export type OfficialIconName = keyof typeof OFFICIAL_VISUAL_ART.icons

export const OFFICIAL_ICON_FALLBACK: Readonly<Record<OfficialIconName, string>> = Object.freeze({
  convergence: '✧',
  essence: '◆',
  resonance: '✧',
  ruins: '▰',
  vitalCore: '✦',
  void: '◉',
})
