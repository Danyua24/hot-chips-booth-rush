/**
 * Local leaderboard. Works with no network: one table per calendar day in localStorage.
 * Nicknames come from a fixed list, so nobody types a name and nothing personal is stored.
 */
const Board = (() => {
  const FIRST = ['Salty', 'Crispy', 'Turbo', 'Sneaky', 'Golden', 'Rowdy', 'Lucky', 'Stormy', 'Hungry', 'Cosmic', 'Dizzy', 'Fearless', 'Grumpy', 'Mighty', 'Slippery', 'Speedy', 'Sleepy', 'Windy', 'Peckish', 'Royal']
  const LAST = ['Beak', 'Feather', 'Chip', 'Vinegar', 'Anchor', 'Swoop', 'Ketchup', 'Pebble', 'Captain', 'Biscuit', 'Barnacle', 'Pirate', 'Pickle', 'Wing', 'Squall', 'Nugget', 'Buoy', 'Kipper', 'Flapper', 'Lighthouse']
  const KEEP = 200
  const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  const nickname = (random = Math.random) => FIRST[Math.floor(random() * FIRST.length)] + ' ' + LAST[Math.floor(random() * LAST.length)]
  const order = (a, b) => b.score - a.score || a.at - b.at

  /**
   * @param {{getItem(k:string):string|null,setItem(k:string,v:string):void}} storage
   * @param {() => string} [today] calendar day used as the table name
   */
  function open(storage, today = day) {
    let memory = {}
    const key = () => 'boothrush.' + today()
    function read() {
      try {
        const rows = JSON.parse(storage.getItem(key()) || '[]')
        return Array.isArray(rows) ? rows.filter(r => r && typeof r.name === 'string' && Number.isFinite(r.score)) : []
      } catch { return memory[key()] || [] }
    }
    function write(rows) {
      memory = { [key()]: rows }
      try { storage.setItem(key(), JSON.stringify(rows)) } catch { /* a full or blocked store must never stop the game */ }
    }
    return {
      read,
      add(row) { const rows = [...read(), row].sort(order).slice(0, KEEP); write(rows); return rows.findIndex(r => r.id === row.id) + 1 },
      rename(id, name) { write(read().map(r => r.id === id ? { ...r, name } : r)) },
      clear() { write([]) },
      csv() { return ['rank,nickname,score,trucks,accuracy_percent,best_reaction_ms,time', ...read().map((r, i) => [i + 1, r.name, r.score, r.trucks, r.accuracy, r.reaction ?? '', new Date(r.at).toISOString()].join(','))].join('\n') }
    }
  }
  return { open, day, nickname }
})()
if (typeof module !== 'undefined') module.exports = Board
