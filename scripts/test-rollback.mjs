import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = mkdtempSync(join(tmpdir(), 'dsh-ops-rollback-'))
const current = join(root, 'current')
const backup = join(root, 'backups', '2026-01-01T00-00-00')
const history = join(root, 'history.json')
const runRollback = () => spawnSync(process.execPath, [fileURLToPath(new URL('./rollback.mjs', import.meta.url))], {
  env: { ...process.env, DSH_OPS_DEPLOY_ROOT: root, DSH_HOME: root },
  encoding: 'utf8',
})
try {
  mkdirSync(current)
  mkdirSync(backup, { recursive: true })
  writeFileSync(join(current, 'version'), 'current')
  writeFileSync(join(backup, 'version'), 'backup')

  for (const invalid of ['{', '{}']) {
    writeFileSync(history, invalid)
    const result = runRollback()
    assert.ifError(result.error)
    assert.notEqual(result.status, 0)
    assert.equal(readFileSync(join(current, 'version'), 'utf8'), 'current')
    assert.equal(readFileSync(join(backup, 'version'), 'utf8'), 'backup')
    assert.equal(readFileSync(history, 'utf8'), invalid)
  }

  writeFileSync(history, '[]')
  const result = runRollback()
  assert.ifError(result.error)
  assert.equal(result.status, 0, result.stderr)
  assert.equal(readFileSync(join(current, 'version'), 'utf8'), 'backup')
  const [entry] = JSON.parse(readFileSync(history, 'utf8'))
  assert.equal(entry.action, 'rollback')
  assert.equal(readFileSync(join(entry.displaced, 'version'), 'utf8'), 'current')
} finally {
  rmSync(root, { recursive: true, force: true })
}
console.log('Rollback: invalid history preserves both snapshots, valid history records the restore')
