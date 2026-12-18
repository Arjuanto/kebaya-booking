// Swagger (#87): setiap rute Express harus tercantum di src/openapi.js, dan sebaliknya.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const openapi = require('../src/openapi');

const DOC_ROUTES = ['get /openapi.json', 'get /docs'];

test('rute di openapi.js sama dengan rute Express', () => {
  const fromApp = [];
  for (const layer of createApp().router.stack) {
    const prefix = layer.name === 'router' ? layer.rawPath : '';
    const routes = layer.name === 'router' ? layer.handle.stack.map((l) => l.route) : [layer.route];
    for (const r of routes.filter(Boolean)) {
      const path = (prefix + (r.path === '/' ? '' : r.path)).replace(/^\/api\/v1/, '').replace(/:(\w+)/g, '{$1}');
      for (const m of Object.keys(r.methods)) fromApp.push(`${m} ${path}`);
    }
  }
  const fromSpec = Object.entries(openapi.paths).flatMap(([p, ops]) => Object.keys(ops).map((m) => `${m} ${p}`));
  assert.deepEqual(fromApp.filter((r) => !DOC_ROUTES.includes(r)).sort(), fromSpec.sort());
  assert.deepEqual(fromApp.filter((r) => DOC_ROUTES.includes(r)).sort(), [...DOC_ROUTES].sort());
});

test('setiap $ref menunjuk skema yang ada', () => {
  const refs = JSON.stringify(openapi).match(/#\/components\/schemas\/\w+/g);
  for (const r of new Set(refs)) assert.ok(openapi.components.schemas[r.split('/').pop()], r);
});
