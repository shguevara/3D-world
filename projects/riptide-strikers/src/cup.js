// A checkpoint is a list of completed legs. A loss leaves the current
// stop available. Quick matches, exhibitions and replays cannot advance it.
const KEY = 'riptide-cup-1'
export class TideCup {
  constructor(storage) {
    this.scores = []
    this.titles = 0
    this.storage = storage
    this.persistent = false
    try {
      const saved = JSON.parse(storage.getItem(KEY))
      if (
        Array.isArray(saved?.scores) &&
        saved.scores.length <= 3 &&
        saved.scores.every(
          (pair) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            pair.every((n) => Number.isSafeInteger(n) && n >= 0 && n <= 999) &&
            pair[0] > pair[1]
        )
      ) {
        this.scores = saved.scores
        if (Number.isSafeInteger(saved.titles) && saved.titles >= 0) this.titles = saved.titles
      }
      this.persistent = true
    } catch {}
  }
  get next() {
    return this.scores.length % 3
  }
  record(match) {
    if (!match.cup || match.phase !== 'result' || match.recorded) return
    match.recorded = true
    if (match.venue !== this.next || match.score[0] <= match.score[1]) return
    if (!this.next) this.scores = []
    this.scores.push([...match.score])
    if (this.scores.length === 3) this.titles++
    try {
      this.storage.setItem(KEY, JSON.stringify({ scores: this.scores, titles: this.titles }))
      this.persistent = true
    } catch {
      this.persistent = false
    }
  }
}
export function localCup() {
  let store
  try {
    store = window.localStorage
  } catch {}
  return new TideCup(store)
}
