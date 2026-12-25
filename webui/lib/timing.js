// When a saved value shows up in game, traced from the Bahamut source.
const RULES = [
  [/^(auth|lobby|world)\./, (m) => `After ${m[1]} restart`],
  [/RESET_UTC_OFFSET/, 'After map restart'],
  [/(BASE|MOUNT)_SPEED/, 'Next zone change or mount/dismount'],
  [/PLAYER_(HP|MP|STATS)_MULT/, 'After relog or gear change'],
  [/(MOB|NM)_(HP|MP|STATS)_MULT/, 'Next monster spawn'],
  [/TP_GAIN_MULT/, 'Next TP gain'],
  [/AUTO_ATTACK_MULT/, 'Next auto-attack'],
  [/(MAGIC_DAMAGE|HEALING)_MULT|FORCE_CAST/, 'Next cast'],
  [/EXP_RATE|GEAR_WEAR|SPIRITBOND/, 'Next kill'],
  [/PARTY_LOOT/, 'Next loot drop'],
  [/TELEPORT_ANIMA/, 'Next teleport'],
  [/AIRSHIP/, 'Next airship booking'],
  [/UNENDING_JOURNEY|ARRIVAL_/, 'Next zone-in'],
  [/GUILDLEVE_APPRAISAL/, 'Next craft'],
  [/ALL_SAINTS/, 'Next world tick'],
  [/AUDIT_GM/, 'Next GM command'],
]

export function timing(key) {
  for (const [pattern, label] of RULES) {
    const match = key.match(pattern)
    if (match) return typeof label === 'function' ? label(match) : label
  }
  return 'Timing not verified'
}
