import assert from 'node:assert/strict'
import { inspectFunnelExposure } from '../lib/exposure.js'

const hp = 'h.example.ts.net:443'
const web = { [hp]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:3080' } } } }
const inspect = (config) => inspectFunnelExposure(config, '3080')
assert.equal(inspect({ Web: web }).state, 'not-detected')
assert.equal(inspect({ Web: web, AllowFunnel: { [hp]: true } }).state, 'detected')
assert.equal(inspect({ Web: web, AllowFunnel: { [hp]: false } }).state, 'not-detected')
assert.equal(inspect({ Web: web, AllowFunnel: { 'other.example.ts.net:443': true } }).state, 'not-detected')
assert.equal(inspect({ Web: web, AllowFunnel: { 'h.example.ts.net:8443': true } }).state, 'not-detected')
assert.equal(inspect({ Web: { [hp]: { Handlers: { '/app': { Proxy: 'http://localhost:3080/' } } } }, AllowFunnel: { [hp]: true } }).state, 'detected')
assert.equal(inspect({ Web: { [hp]: { Handlers: { '/': { Proxy: 'http://127.0.0.1:9999' } } } }, AllowFunnel: { [hp]: true } }).state, 'not-detected')
assert.equal(inspect({ Foreground: { session: { Web: web, AllowFunnel: { [hp]: true } } } }).state, 'detected')
assert.equal(inspect({ Web: web, Foreground: { session: { AllowFunnel: { [hp]: true } } } }).state, 'detected')
assert.equal(inspect({ TCP: { '443': { TCPForward: '127.0.0.1:3080' } }, AllowFunnel: { [hp]: true } }).state, 'detected')
assert.equal(inspect({ TCP: { '443': { TCPForward: '[::1]:3080' } }, AllowFunnel: { [hp]: true } }).state, 'detected')
for (const [proxy, port] of [
  ['http://127.0.0.1', 80],
  ['http://localhost:80', 80],
  ['https://[::1]', 443],
  ['https://127.0.0.1:443', 443],
]) {
  const config = { Web: { [hp]: { Handlers: { '/': { Proxy: proxy } } } }, AllowFunnel: { [hp]: true } }
  assert.equal(inspectFunnelExposure(config, port).state, 'detected', proxy)
  assert.equal(inspectFunnelExposure(config, 3080).state, 'not-detected', proxy)
}
for (const config of [[], 'garbage', { AllowFunnel: [] }, { AllowFunnel: { [hp]: 'true' } }, { Web: [] }, { Foreground: { bad: [] } }]) assert.equal(inspect(config).state, 'unknown')
assert.equal(inspect(null).state, 'not-detected')
console.log('Funnel exposure: exact host/port, unrelated services, subpaths, foreground, TCP and unknown-state tests passed')
