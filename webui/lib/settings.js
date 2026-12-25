// Reads the tracked defaults and writes only settings/zz_webui.lua.
import { readFile, readdir, rename, writeFile, chmod } from 'node:fs/promises'
import path from 'node:path'
import { timing } from './timing.js'

const root = () => process.env.SETTINGS_DIR || '/settings'
const OUT = 'zz_webui.lua' // loaded after other local files, so it wins
const DOMAINS = ['main', 'map', 'lobby', 'auth', 'world'] // no network/logging: credentials
const CHOICES = { ALL_SAINTS_WAKE: ['auto', 'on', 'off'] }
const VAL = String.raw`(true|false|-?\d+(?:\.\d+)?|'[^']*')`

const parse = (v) => (v === 'true' ? true : v === 'false' ? false : v[0] === "'" ? v.slice(1, -1) : Number(v))
const lua = (v) => (typeof v === 'string' ? `'${v}'` : String(v))

async function defaults() {
  const out = {}
  for (const domain of DOMAINS) {
    const text = await readFile(path.join(root(), 'default', `${domain}.lua`), 'utf8')
    const line = new RegExp(String.raw`^    (\w+)\s*=\s*${VAL},[ \t]*(?:--[ \t]*(.*?))?\r?$`, 'gm')
    for (const [, key, raw, note = ''] of text.matchAll(line)) {
      const value = parse(raw)
      if (typeof value === 'string' && !CHOICES[key]) continue
      out[`${domain}.${key}`] = { value, note }
    }
  }
  return out
}

async function assigned(file) {
  const text = await readFile(path.join(root(), file), 'utf8').catch((e) => {
    if (e.code === 'ENOENT') return ''
    throw e
  })
  const line = new RegExp(String.raw`^\s*bahamut\.settings\.(\w+)\.(\w+)\s*=\s*${VAL}`, 'gm')
  return Object.fromEntries([...text.matchAll(line)].map(([, d, k, v]) => [`${d}.${k}`, parse(v)]))
}

export async function state() {
  const base = await defaults()
  const local = {}
  const files = (await readdir(root())).filter((f) => f.endsWith('.lua')).sort()
  for (const file of files) Object.assign(local, await assigned(file))
  return Object.entries(base).map(([key, { value, note }]) => {
    const [domain, name] = key.split('.')
    return {
      key, note, value: local[key] ?? value, default: value,
      choices: CHOICES[name] ?? null,
      when: timing(key),
    }
  })
}

async function write(changes) {
  const base = await defaults()
  const current = await assigned(OUT)
  for (const [key, v] of Object.entries(changes)) {
    if (!Object.hasOwn(base, key)) throw new RangeError(`unknown setting ${key}`)
    if (v === null) { delete current[key]; continue }
    const d = base[key].value
    const ok =
      typeof d === 'boolean' ? typeof v === 'boolean'
      : typeof d === 'string' ? CHOICES[key.split('.')[1]].includes(v)
      : Number.isFinite(v) && (v >= 0 || key.includes('OFFSET'))
    if (!ok) throw new RangeError(`bad value for ${key}`)
    current[key] = v
  }
  const body = '-- Written by the web UI. Delete this file to undo everything it changed.\n' +
    Object.keys(current).sort().map((k) => `bahamut.settings.${k} = ${lua(current[k])}\n`).join('')
  const tmp = path.join(root(), `${OUT}.tmp`)
  await writeFile(tmp, body)
  await chmod(tmp, 0o644)
  await rename(tmp, path.join(root(), OUT)) // atomic: the server never reads half a file
}

// One save at a time, so two quick toggles cannot overwrite each other.
let queue = Promise.resolve()
export function save(changes) {
  const run = queue.then(() => write(changes))
  queue = run.catch(() => {})
  return run
}
