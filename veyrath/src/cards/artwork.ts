import { alpha } from './alpha'
import { alpha002 } from './alpha002'
import { newCreatures } from './newCreatures'
import type { CardDefinition, Faction } from '../types/game'

export const factionArtwork: Record<Faction, string> = {
  Primordial: '/assets/cards/artwork/primordial.jpg',
  Abissal: '/assets/cards/artwork/abissal.jpg',
  Tecnológica: '/assets/cards/artwork/tecnologica.jpg',
  Celestial: '/assets/cards/artwork/celestial.jpg',
  Arcana: '/assets/cards/artwork/arcana.jpg',
}

// Exact source paths, bound to stable IDs independently of display names.
export const officialCardFiles = {
  'art-161':'Convergence/Aurenor, Dragão do Jardim Solar.webp',
  'art-162':'Convergence/Sylmora, Guardiã das Runas Vivas.webp',
  'art-163':'Convergence/Varkron, Devorador de Circuitos.webp',
  'art-164':'Convergence/Morzyra, Senhora do Éter Sombrio.webp',
  'art-165':'Convergence/Caeltron, Guardião da Aurora Mecânica.webp',
  'art-156':'Convergence/Thornyx, Predador da Fratura.webp',
  'art-157':'Convergence/Arvex, Colosso da Mata de Ferro.webp',
  'art-158':'Convergence/Noctyra, Oráculo do Eclipse.webp',
  'art-159':'Convergence/Zyphron, Dragão do Circuito Arcano.webp',
  'art-160':'Convergence/Elythra, Arquiteta das Estrelas.webp',
  'art-151':'Convergence/Verdiel, Guardião do Jardim Celeste.webp',
  'art-152':'Convergence/Myrath, Dragão das Raízes Arcanas.webp',
  'art-153':'Convergence/Kharvox, Máquina do Abismo.webp',
  'art-154':'Convergence/Nyzareth, Feiticeira do Véu Proibido.webp',
  'art-155':'Convergence/Solvex, Sentinela do Firmamento.webp',
  'art-146':'Convergence/Thalvyr, Guardião da Seiva Sombria.webp',
  'art-147':'Convergence/Kryvora, Sentinela da Floresta Mecânica.webp',
  'art-148':'Convergence/Lumivor, Devorador da Aurora.webp',
  'art-149':'Convergence/Velystron, Arquiteto das Runas.webp',
  'art-150':'Convergence/Aelyra, Tecelã do Firmamento.webp',
  'art-140':'Spells/Julgamento Radiante.webp',
  'art-141':'Spells/Retorno à Alvorada.webp',
  'art-142':'Spells/Luz Protetora.webp',
  'art-143':'Spells/Asas da Salvação.webp',
  'art-144':'Spells/Resposta do Firmamento.webp',
  'art-145':'Spells/Muralha do Alvorecer.webp',
  'art-111':'creatures/Aprendiz das Runas.webp',
  'art-112':'creatures/Faísca do Éter.webp',
  'art-113':'creatures/Escriba Dimensional.webp',
  'art-114':'creatures/Guardião dos Glifos.webp',
  'art-115':'creatures/Familiar de Cristal.webp',
  'art-116':'creatures/Maga das Correntes Astrais.webp',
  'art-117':'creatures/Observador do Véu.webp',
  'art-118':'creatures/Caçador de Fragmentos.webp',
  'art-119':'creatures/Tecelã de Feitiços.webp',
  'art-120':'creatures/Golem de Runas.webp',
  'art-121':'creatures/Oráculo da Fratura.webp',
  'art-122':'creatures/Duelista do Prisma.webp',
  'art-123':'creatures/Arcanista das Marés.webp',
  'art-124':'creatures/Quimera do Éter.webp',
  'art-125':'creatures/Dragão das Mil Runas.webp',
  'art-126':'creatures/Vaelora, Senhora dos Portais.webp',
  'art-127':'creatures/Xerathiel, Arquimago da Fratura.webp',
  'art-128':'Spells/Pulso Arcano.webp',
  'art-129':'Spells/Escudo Prismático.webp',
  'art-130':'Spells/Canalizar Éter.webp',
  'art-131':'Spells/Escrita das Runas.webp',
  'art-132':'Spells/Ecos do Grimório.webp',
  'art-133':'Spells/Desvio Dimensional.webp',
  'art-134':'Spells/Ruptura do Éter.webp',
  'art-135':'Spells/Retorno pelas Runas.webp',
  'art-136':'Spells/Barreira de Glifos.webp',
  'art-137':'Spells/Reflexo Prismático.webp',
  'art-138':'Spells/Reação Arcana.webp',
  'art-139':'Spells/Selo da Fratura.webp',
  'art-088':'creatures/Centelha Guardiã.webp',
  'art-089':'creatures/Mensageiro do Alvorecer.webp',
  'art-090':'creatures/Acólita da Aurora.webp',
  'art-091':'creatures/Sentinela de Luz.webp',
  'art-092':'creatures/Falcão dos Céus.webp',
  'art-093':'creatures/Clérigo do Firmamento.webp',
  'art-094':'creatures/Cavaleira da Alvorada.webp',
  'art-095':'creatures/Guardião das Preces.webp',
  'art-096':'creatures/Sacerdotisa do Horizonte.webp',
  'art-097':'creatures/Grifo da Luz Dourada.webp',
  'art-098':'creatures/Paladino do Sol Nascente.webp',
  'art-099':'creatures/Arauto das Estrelas.webp',
  'art-100':'creatures/Leão do Zênite.webp',
  'art-101':'creatures/Guardião dos Sete Céus.webp',
  'art-102':'creatures/Dragão da Aurora Eterna.webp',
  'art-103':'creatures/Solarius, Juiz do Firmamento.webp',
  'art-104':'creatures/Aurethiel, Guardiã da Criação.webp',
  'art-105':'Spells/Luz Revigorante.webp',
  'art-106':'Spells/Bênção do Alvorecer.webp',
  'art-107':'Spells/Prece Restauradora.webp',
  'art-108':'Spells/Escudo da Aurora.webp',
  'art-109':'Spells/Chamado do Firmamento.webp',
  'art-110':'Spells/Círculo de Cura.webp',
  'art-078':'Spells/Impulso de Sistema.webp',
  'art-079':'Spells/Reciclagem de Componentes.webp',
  'art-080':'Spells/Descarga Eletromagnética.webp',
  'art-081':'Spells/Protocolo de Reparo.webp',
  'art-082':'Spells/Bloqueio de Frequência.webp',
  'art-083':'Spells/Reativação de Emergência.webp',
  'art-084':'Spells/Campo de Contenção.webp',
  'art-085':'Spells/Blindagem Reativa.webp',
  'art-086':'Spells/Sobrecarga de Defesa.webp',
  'art-087':'Spells/Protocolo Antirrastreio.webp',
  'art-059':'creatures/Drone Sentinela.webp',
  'art-060':'creatures/Unidade de Reparo T-1.webp',
  'art-061':'creatures/Batedor Cibernético.webp',
  'art-062':'creatures/Operador de Campo V-2.webp',
  'art-063':'creatures/Autômato de Contenção 2.webp',
  'art-064':'creatures/Androide de Combate K-4.webp',
  'art-065':'creatures/Engenheira de Núcleo Lyra.webp',
  'art-066':'creatures/Guardião de Circuitos 3.webp',
  'art-067':'creatures/Interceptor VX-9.webp',
  'art-068':'creatures/Médico de Nanoliga.webp',
  'art-069':'creatures/Titã de Aço K-12.webp',
  'art-070':'creatures/Inquisidor Neural.webp',
  'art-071':'creatures/Aranha de Cerco Ônix.webp',
  'art-072':'creatures/Protetor da Rede Central.webp',
  'art-073':'creatures/Colosso de Guerra Z-7.webp',
  'art-074':'creatures/Hyperion, Fortaleza Autônoma.webp',
  'art-075':'creatures/Nexus Prime, Consciência Suprema.webp',
  'art-076':'Spells/Reparo Rápido.webp',
  'art-077':'Spells/Barreira Portátil.webp',
  'art-058': 'Spells/Colheita de Almas.webp',
  'art-057': 'Spells/Abraço Sombrio.webp',
  'art-056': 'Spells/Eco do Sacrifício.webp',
  'art-054': 'Spells/Tributo Sombrio.webp',
  'art-055': 'creatures/Zarveth, Soberano do Abismo.webp',
  'art-052': 'Spells/Vingança das Cinzas.webp',
  'art-053': 'Spells/Pacto da Última Sombra.webp',
  'art-051': 'Spells/Fome do Crepúsculo.webp',
  'art-049': 'Spells/Marca do Crepúsculo.webp',
  'art-050': 'Spells/Correntes do Vazio.webp',
  'art-044': 'creatures/Dragão da Noite Voraz.webp',
  'art-045': 'creatures/Vharuun, Devorador do Véu.webp',
  'art-046': 'Spells/Sussurro das Cinzas.webp',
  'art-047': 'Spells/Memórias do Abismo.webp',
  'art-048': 'Spells/Retorno dos Esquecidos.webp',
  'alpha-001': 'creatures/Tharok, Presa Selvagem.webp',
  'alpha-002': 'creatures/Sylvara, Guardiã Ancestral.webp',
  'alpha-003': 'creatures/Vaelthar, Dragão das Origens.webp',
  'alpha-004': 'creatures/Vornek, Devorador de Almas.webp',
  'alpha-005': 'creatures/Malzeth, Ceifador do Vazio.webp',
  'alpha-006': 'creatures/Nharvok, Soberano da Ruína.webp',
  'alpha-007': 'creatures/KRX-01, Unidade Exploradora.webp',
  'alpha-008': 'creatures/Vektor-7, Sentinela Neural.webp',
  'alpha-009': 'creatures/Omega Kryon, Titã Mecânico.webp',
  'alpha-010': 'creatures/Aelion, Mensageiro Astral.webp',
  'alpha-011': 'creatures/Seraphys, Guardião da Luz.webp',
  'alpha-012': 'creatures/Elyzhar, Juiz Celestial.webp',
  'alpha-013': 'creatures/Zyren, Aprendiz do Éter.webp',
  'alpha-014': 'creatures/Nyxara, Tecelã Dimensional.webp',
  'alpha-015': 'creatures/Zhaevor, Arquimago do Caos.webp',
  'alpha-016': 'Spells/Renascimento Selvagem.webp',
  'alpha-017': 'Spells/Pacto da Escuridão.webp',
  'alpha-018': 'Spells/Sobrecarga Neural.webp',
  'alpha-019': 'Spells/Purificação Divina.webp',
  'alpha-020': 'Spells/Fluxo Dimensional.webp',
  'alpha-021': 'Spells/Fúria da Floresta.webp',
  'alpha-022': 'Spells/Último Suspiro.webp',
  'alpha-023': 'Spells/Protocolo de Emergência.webp',
  'alpha-024': 'Spells/Intervenção Astral.webp',
  'alpha-025': 'Spells/Selo da Anulação.webp',
  'alpha-026': 'Convergence/Morvath, Dragão Corrompido.webp',
  'alpha-027': 'Convergence/Vaeltron, Titã Biomecânico.webp',
  'alpha-028': 'Convergence/Aelgor, Guardião da Criação.webp',
  'alpha-029': 'Convergence/Sylzhar, Dragão do Éter.webp',
  'alpha-030': 'Convergence/Nhartron, Máquina Profana.webp',
  'alpha-031': 'Convergence/Azrael, Divindade Caída.webp',
  'alpha-032': 'Convergence/Vhorzeth, Feiticeiro Proibido.webp',
  'alpha-033': 'Convergence/Elytron, Serafim Mecânico.webp',
  'alpha-034': 'Convergence/Nexzhar, Inteligência Arcana.webp',
  'alpha-035': 'Convergence/Aethyra, Deusa da Ressonância.webp',
  'art-001': 'creatures/Broto Vigia.webp',
  'art-002': 'creatures/Besta da Fenda Sombria.webp',
  'art-003': 'creatures/Acólita do Eclipse.webp',
  'art-004': 'creatures/Coruja da Mata Antiga.webp',
  'art-005': 'creatures/Cervo da Aurora Verde.webp',
  'art-006': 'creatures/Ancião das Copas.webp',
  'art-007': 'creatures/Ceifador Errante.webp',
  'art-008': 'creatures/Fera do Véu Partido.webp',
  'art-009': 'creatures/Verme Devoralmas.webp',
  'art-010': 'Spells/Seiva Renovadora.webp',
  'art-011': 'Spells/Garras da Floresta.webp',
  'art-012': 'Spells/Casca Ancestral.webp',
  'art-013': 'Spells/Espinhos Ocultos.webp',
  'art-014': 'Spells/Barreira de Raízes.webp',
  'art-015': 'creatures/Serpente do Musgo.webp',
  'art-016': 'creatures/Mantícora das Vinhas.webp',
  'art-017': 'creatures/Semente Errante.webp',
  'art-018': 'creatures/Druida de Verdan.webp',
  'art-019': 'creatures/Basilisco de Pedra Viva.webp',
  'art-020': 'creatures/Rhazek, Arauto das Cinzas.webp',
  'art-021': 'Spells/Névoa Vital.webp',
  'art-022': 'creatures/Lobo das Raízes.webp',
  'art-023': 'creatures/Vigia das Ruínas.webp',
  'art-024': 'creatures/Sentinela do Abismo.webp',
  'art-025': 'creatures/Colosso de Raizfunda.webp',
  'art-026': 'creatures/Devorador de Ecos.webp',
  'art-027': 'creatures/Dragão do Coração Verde.webp',
  'art-028': 'creatures/Javali Rochadura.webp',
  'art-029': 'creatures/Carrasco do Crepúsculo.webp',
  'art-030': 'creatures/Urso Cascaferro.webp',
  'art-031': 'creatures/Guardião dos Esporos.webp',
  'art-032': 'creatures/Hidra das Nascentes.webp',
  'art-033': 'creatures/Mãe dos Sussurros.webp',
  'art-034': 'creatures/Cavaleiro do Luto.webp',
  'art-035': 'creatures/Eldravar, Espírito da Floresta Eterna.webp',
  'art-036': 'creatures/Oráculo das Cinzas.webp',
  'art-037': 'Spells/Crescimento Selvagem.webp',
  'art-038': 'Spells/Chamado das Raízes.webp',
  'art-039': 'Spells/Despertar da Floresta.webp',
  'art-040': 'Spells/Reação da Floresta.webp',
  'art-041': 'Spells/Pacto da Mata Viva.webp',
  'art-042': 'creatures/Rastejante do Véu.webp',
  'art-043': 'Spells/Última Semente.webp',
} as const

export const officialFrameFiles = {
  Primordial: 'molduras/Moldura Fantástica de Floresta Encantada.png',
  Abissal: 'molduras/Moldura Gótica com Energia Magenta.png',
  Tecnológica: 'molduras/Moldura Mecânica Sci-Fi Azul Neon.png',
  Celestial: 'molduras/Moldura Celestial Dourada com Asas.png',
  Arcana: 'molduras/Moldura Arcana Roxa com Cristais.png',
} as const satisfies Record<Faction, string>

const assetModules = import.meta.glob<string>([
  '../art/**/*.{webp,png}',
  '!../art/Arenas/**',
  '!../art/Backgrounds/**',
  '!../art/Branding/**',
  '!../art/Icons/**',
], {
  eager: true, query: '?url', import: 'default',
})

export function resolveAssetRegistry(
  files: Readonly<Record<string, string>>,
  modules: Readonly<Record<string, string>>,
  expectedKeys: readonly string[],
) {
  const urls: Partial<Record<string, string>> = {}
  const errors: string[] = []
  const counts = new Map<string, number>()
  for (const file of Object.values(files)) counts.set(file, (counts.get(file) ?? 0) + 1)
  for (const key of expectedKeys) {
    const file = files[key]
    if (!file) { errors.push('Sem associação: ' + key); continue }
    if ((counts.get(file) ?? 0) > 1) { errors.push('Associação duplicada: ' + key + ' → ' + file); continue }
    const url = modules['../art/' + file]
    if (!url) { errors.push('Arquivo ausente: ' + key + ' → ' + file); continue }
    urls[key] = url
  }
  for (const key of Object.keys(files)) if (!expectedKeys.includes(key)) errors.push('Identificador desconhecido: ' + key)
  return { urls, errors }
}
// Both official collections are complete.
const expectedCardArt = [...alpha, ...alpha002, ...newCreatures].map(card => card.id)
const cards = resolveAssetRegistry(officialCardFiles, assetModules, expectedCardArt)
const frames = resolveAssetRegistry(officialFrameFiles, assetModules, Object.keys(officialFrameFiles))
export const officialArtByCard: Readonly<Partial<Record<string, string>>> = Object.freeze(cards.urls)
export const officialFrameByFaction: Readonly<Partial<Record<Faction, string>>> = Object.freeze(frames.urls)
export const officialConvergenceFrameFile = 'molduras/Moldura Convergente.webp'
const convergenceFrame = resolveAssetRegistry({ convergence: officialConvergenceFrameFile }, assetModules, ['convergence'])
export const officialConvergenceFrame = convergenceFrame.urls.convergence
export const assetRegistryErrors = Object.freeze([...cards.errors, ...frames.errors, ...convergenceFrame.errors])

if (assetRegistryErrors.length) console.warn('Veyrath: assets oficiais com pendências', assetRegistryErrors)

// Optional standalone illustrations for fallback/template cards.
export const artworkByCard: Readonly<Partial<Record<string, string>>> = {}
export function artworkSources(card: CardDefinition, originals = artworkByCard): string[] {
  if (card.convergence) return originals[card.id] ? [originals[card.id]!] : []
  const fallback = factionArtwork[card.faction]
  const original = originals[card.id]
  return original && original !== fallback ? [original, fallback] : [fallback]
}

