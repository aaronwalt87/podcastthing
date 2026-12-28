import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'

function load(module, context = {}) {
  const exports = {}
  const source = fs.readFileSync('src/lib/' + module + '.ts', 'utf8')
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  }}).outputText, { exports, ...context })
  return exports
}

const adapter = load('quote-feed')
const now = Date.now()
const sample = { lt: { p: '125', tm: now }, p1d: { c: '100' } }
assert.equal(adapter.parseTrade(sample, now).price, 125)
for (const bad of [null, {}, { ...sample, p1d: { c: 0 } }, { ...sample, lt: { p: 'NaN', tm: now } },
  { ...sample, lt: { p: '125', tm: now + 3600000 } }]) assert.equal(adapter.parseTrade(bad, now), null)

const env = { FINAZON_API_KEY: 'fixture' }
const symbols = []
let cache, down = false, locked = false
const redis = { get: async () => cache, set: async (_, data) => { cache = data } }
const feed = load('finazon', {
  process: { env }, URL, AbortSignal,
  require: name => name === './quote-feed' ? adapter : name === './redis'
    ? { getRedis: () => redis, acquireLock: async () => !locked } : {},
  fetch: async (url, options) => {
    symbols.push(url.searchParams.get('ticker'))
    assert(!url.href.includes('fixture'))
    assert.equal(options.headers.Authorization, 'apikey fixture')
    return { ok: !down, json: async () => sample }
  }
})
const tracked = ['SPY', 'QQQ', 'NVDA'].map(symbol => ({symbol}))
const base = { quotes: [{symbol:'SPY', price:100, updatedAt:now-10000, history:[90,100]}], updatedAt:0, marketState:'REGULAR' }
const read = () => feed.withPublicQuotes(base, tracked)
assert.equal(await read(), base)
env.FINAZON_PUBLIC_DISPLAY = 'true'
await feed.withPublicQuotes({...base, marketState:'CLOSED'}, tracked)
assert.equal(symbols.length, 0)
const first = await read()
assert.equal(first.quotes[0].changePercent, 25)
assert.deepEqual(first.quotes[0].history, [90,100])
assert.equal(first.advancers, 2)
locked = true
await read()
assert.deepEqual(symbols, ['SPY','QQQ'])
locked = false
await read()
assert.deepEqual(symbols, ['SPY','QQQ','NVDA','SPY'])
down = true
assert.equal((await read()).quotes[0].updatedAt, now)
delete env.FINAZON_PUBLIC_DISPLAY
assert.equal(await read(), base)
console.log('Quote feed: access gate, rotation, shared limit, timestamps and fallback passed.')
