import assert from 'node:assert/strict'
import { test } from 'node:test'

const base = (process.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')
const origin = 'http://localhost:5173'

async function read(path, language = 'fr') {
  const response = await fetch(base + path, {
    headers: { Origin: origin, 'Accept-Language': language },
    signal: AbortSignal.timeout(10000),
  })
  assert.equal(response.status, 200, path)
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  assert.equal(response.headers.get('access-control-allow-credentials'), 'true')
  return response.json()
}

test('FastAPI reports a healthy database', async () => {
  const health = await read('/healthz')
  assert.equal(health.status, 'ok')
  assert.equal(health.checks.database, 'ok')
})

for (const [language, title] of [
  ['fr', 'Minuteur'],
  ['en', 'Timer'],
]) {
  test('Timer contract in ' + language, async () => {
    const { server } = await read('/about.json', language)
    assert.deepEqual(server.services, await read('/services', language))
    const timers = server.services.filter((service) => service.name === 'timer')
    assert.equal(timers.length, 1)
    const [timer] = timers
    assert.equal(timer.title, title)
    assert.equal(timer.auth, 'none')
    for (const name of ['daily', 'weekly']) {
      const action = timer.actions.find((item) => item.name === name)
      assert.ok(action, name)
      assert.equal(action.fields.find((field) => field.name === 'hour')?.type, 'number')
      if (name === 'weekly') {
        const day = action.fields.find((field) => field.name === 'day')
        assert.equal(day.type, 'select')
        assert.equal(new Set(day.options.map((option) => option.value)).size, 7)
      }
      for (const key of ['date', 'time', 'weekday'])
        assert.ok(
          action.outputs.some((output) => output.name === key),
          key,
        )
    }
  })
}

for (const [language, title] of [
  ['fr', 'RSS et HTTP'],
  ['en', 'RSS and HTTP'],
]) {
  test('RSS contract in ' + language, async () => {
    const { server } = await read('/about.json', language)
    const feeds = server.services.filter((service) => service.name === 'rss')
    assert.equal(feeds.length, 1)
    const [rss] = feeds
    assert.equal(rss.title, title)
    assert.equal(rss.auth, 'none')
    const article = ['item_id', 'title', 'link', 'summary', 'published_at']
    const expected = {
      new_item: { fields: [['feed_url', true]], outputs: article },
      new_item_matching: {
        fields: [
          ['feed_url', true],
          ['keyword', true],
        ],
        outputs: article,
      },
      new_json_item: {
        fields: [
          ['url', true],
          ['items_path', false],
          ['id_field', true],
        ],
        outputs: ['item_id', 'item'],
      },
    }
    assert.deepEqual(
      rss.actions.map((action) => action.name),
      Object.keys(expected),
    )
    for (const action of rss.actions) {
      assert.ok(action.fields.every((field) => field.type === 'text'))
      assert.deepEqual(
        action.fields.map((field) => [field.name, field.required]),
        expected[action.name].fields,
      )
      assert.deepEqual(
        action.outputs.map((output) => output.name),
        expected[action.name].outputs,
      )
    }
  })
}
