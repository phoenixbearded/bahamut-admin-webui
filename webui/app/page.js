'use client'

import { useEffect, useState } from 'react'

function Control({ setting, onSave }) {
  const { value, choices } = setting
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])

  if (choices)
    return (
      <select value={value} onChange={(e) => onSave(e.target.value)}>
        {choices.map((c) => <option key={c}>{c}</option>)}
      </select>
    )
  if (typeof value === 'boolean')
    return <input type="checkbox" role="switch" aria-label={setting.key} checked={value} onChange={(e) => onSave(e.target.checked)} />

  // Save numbers on blur or Enter, not on every keystroke.
  const commit = () => {
    if (draft === '') return setDraft(value)
    if (Number(draft) !== value) onSave(Number(draft))
  }
  return (
    <input type="number" step="any" value={draft}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()} />
  )
}

// PLAYER_HP_MULT -> "Player HP multiplier"
const WORDS = { HP: 'HP', MP: 'MP', TP: 'TP', EXP: 'EXP', NM: 'NM', WHM: 'White Mage', BLM: 'Black Mage', UTC: 'UTC', GM: 'GM', IP: 'IP', MS: '(ms)', MULT: 'multiplier' }
const name = (key) => {
  const text = key.split('.')[1].split('_').map((w) => WORDS[w] ?? w.toLowerCase()).join(' ')
  return text[0].toUpperCase() + text.slice(1)
}
const changed = (s) => s.value !== s.default

// First match wins, so every setting lands on exactly one page.
const PAGES = [
  ['travel', 'Movement & travel', (k) => /SPEED|TELEPORT|AIRSHIP/.test(k)],
  ['nm', 'Notorious monsters', (k) => k.startsWith('main.NM_')],
  ['mobs', 'Monsters', (k) => k.startsWith('main.MOB_')],
  ['player', 'Player & combat', (k) => /PLAYER_|EXP_RATE|FORCE_CAST|WHM_|BLM_/.test(k)],
  ['services', 'Accounts & services', (k) => /^(auth|lobby|world)\./.test(k)],
  ['world', 'World & rules', () => true],
]
const TABS = [['changed', 'Changed'], ...['player', 'mobs', 'nm', 'travel', 'world', 'services']
  .map((id) => [id, PAGES.find((p) => p[0] === id)[1]])]
const pageOf = (s) => PAGES.find((p) => p[2](s.key))[0]

export default function App() {
  const [settings, setSettings] = useState([])
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('')
  const [tab, setTab] = useState('player')

  async function load() {
    const res = await fetch('/api/settings')
    if (!res.ok) throw new Error(await res.text())
    setSettings(await res.json())
  }

  useEffect(() => { load().catch((e) => setMessage(`Load failed: ${e.message}`)) }, [])

  // Keep the page in the URL so reload and the back button work.
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1)
      if (TABS.some((t) => t[0] === id)) setTab(id)
    }
    read()
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])

  async function save(key, value) {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value }),
      })
      if (!res.ok) throw new Error(await res.text())
      await load()
      const when = settings.find((s) => s.key === key)?.when
      setMessage(`Saved ${name(key)}. ${when}.`)
    } catch (e) {
      setMessage(`Failed: ${e.message}`)
    }
  }

  const inTab = (id) => (s) => (id === 'changed' ? changed(s) : pageOf(s) === id)
  const query = filter.trim().toLowerCase()
  // A search looks across every page.
  const shown = settings.filter(query ? (s) => `${s.key} ${name(s.key)}`.toLowerCase().includes(query) : inTab(tab))

  return (
    <main data-tab={query ? 'search' : tab}>
      <h1>Bahamut settings</h1>
      <div className="bar">
        <nav>
          {TABS.map(([id, label]) => (
            <a key={id} data-tab={id} href={`#${id}`} aria-current={!query && tab === id ? 'page' : undefined}
              onClick={() => setFilter('')}>
              {label}{id === 'changed' && ` (${settings.filter(changed).length})`}
            </a>
          ))}
        </nav>
        <input type="search" placeholder="Search all settings" value={filter}
          onChange={(e) => setFilter(e.target.value)} />
        <span role="status">{message}</span>
      </div>
      <div className="grid">
        {shown.map((s) => (
          <div className={changed(s) ? 'card changed' : 'card'} key={s.key} data-tab={pageOf(s)}>
            <strong title={s.key}>{name(s.key)}</strong>
            <span className="when">{s.when}</span>
            <small>{s.note}</small>
            <div className="side">
              <Control setting={s} onSave={(v) => save(s.key, v)} />
              <button onClick={() => save(s.key, null)}>Reset</button>
              {changed(s) && <small>Default: {String(s.default)}</small>}
            </div>
          </div>
        ))}
      </div>
      {!shown.length && <p>Nothing to show here.</p>}
    </main>
  )
}
