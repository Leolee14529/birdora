import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import {
  assertConnectedE2eDatabaseIdentity,
  assertE2eDatabaseSafety,
  verifyConnectedE2eDatabase
} from './helpers/e2e-database-guard.js'

const safeConfig = {
  optIn: 'true',
  databaseUrl: 'postgresql://birdora_e2e:test-password@127.0.0.1:5433/birdora_e2e',
  expectedDatabaseName: 'birdora_e2e',
  expectedDatabaseUser: 'birdora_e2e',
  expectedSentinel: 'local-copy-20260722-a1b2c3d4'
}

const safeTarget = {
  hostname: '127.0.0.1',
  databaseName: 'birdora_e2e',
  databaseUser: 'birdora_e2e',
  databaseSchema: 'public',
  databaseComment: 'birdora-e2e:local-copy-20260722-a1b2c3d4',
  serverPort: 5433
}

const safeIdentity = {
  databaseName: 'birdora_e2e',
  databaseUser: 'birdora_e2e',
  databaseSchema: 'public',
  databaseComment: 'birdora-e2e:local-copy-20260722-a1b2c3d4',
  serverAddress: '127.0.0.1',
  serverPort: 5433,
  isSuperuser: false,
  canCreateDatabase: false,
  canCreateRole: false,
  canReplicate: false,
  canBypassRls: false,
  canCreateInDatabase: false,
  canCreateInSchema: false,
  ownsPublicObjects: false,
  isMemberOfElevatedRole: false
}

describe('database E2E safety guard', () => {
  it('accepts an explicitly selected local test database, role, and sentinel', () => {
    expect(assertE2eDatabaseSafety(safeConfig)).toEqual(safeTarget)
  })

  it('requires an exact explicit opt-in', () => {
    for (const optIn of [undefined, '', '1', 'TRUE']) {
      expect(() => assertE2eDatabaseSafety({ ...safeConfig, optIn })).toThrow('set BIRDORA_E2E_ALLOW_DB=true')
    }
  })

  it('requires dedicated database and role identifiers plus a strong sentinel', () => {
    expect(() => assertE2eDatabaseSafety({ ...safeConfig, expectedDatabaseName: 'birdora' })).toThrow(
      'BIRDORA_E2E_DB_NAME must name a dedicated test database'
    )
    expect(() => assertE2eDatabaseSafety({ ...safeConfig, expectedDatabaseUser: 'postgres' })).toThrow(
      'BIRDORA_E2E_DB_USER must name a dedicated test role'
    )
    expect(() => assertE2eDatabaseSafety({ ...safeConfig, expectedSentinel: 'too-short' })).toThrow(
      'BIRDORA_E2E_DB_SENTINEL must be an environment-specific value'
    )
  })

  it('rejects invalid or non-PostgreSQL URLs', () => {
    expect(() => assertE2eDatabaseSafety({ ...safeConfig, databaseUrl: 'not-a-url' })).toThrow(
      'DATABASE_URL must be a valid PostgreSQL URL'
    )
    expect(() => assertE2eDatabaseSafety({ ...safeConfig, databaseUrl: 'mysql://birdora_e2e:p@localhost/birdora_e2e' })).toThrow(
      'DATABASE_URL must use PostgreSQL'
    )
  })

  it('rejects every remote host, including known production hosts', () => {
    for (const host of ['api.birdai-glasses.com', 'db.birdai-glasses.com.', 'prod-db.vendor.example', '192.0.2.10']) {
      const databaseUrl = `postgresql://birdora_e2e:secret@${host}:5433/birdora_e2e`
      expect(() => assertE2eDatabaseSafety({ ...safeConfig, databaseUrl })).toThrow(/production host|loopback address/)
    }
  })

  it('rejects connection parameters that could override the validated target', () => {
    for (const query of ['host=%2Fvar%2Frun%2Fpostgresql', 'hostaddr=203.0.113.8', 'port=5432', 'schema=production']) {
      expect(() => assertE2eDatabaseSafety({
        ...safeConfig,
        databaseUrl: `${safeConfig.databaseUrl}?${query}`
      })).toThrow('query parameters and fragments are not allowed')
    }
  })

  it('requires the URL database and role to match their declarations exactly', () => {
    expect(() => assertE2eDatabaseSafety({ ...safeConfig, expectedDatabaseName: 'BIRDORA_E2E' })).toThrow(
      'database name does not match BIRDORA_E2E_DB_NAME'
    )
    expect(() => assertE2eDatabaseSafety({
      ...safeConfig,
      databaseUrl: 'postgresql://other_e2e:secret@127.0.0.1:5433/birdora_e2e'
    })).toThrow('database user does not match the dedicated BIRDORA_E2E_DB_USER')
  })

  it('re-checks the connected database identity, sentinel, address, and port', () => {
    expect(assertConnectedE2eDatabaseIdentity(safeIdentity, safeTarget)).toBe(safeIdentity)

    for (const changed of [
      { databaseName: 'other_e2e' },
      { databaseUser: 'other_e2e' },
      { databaseSchema: 'production' },
      { databaseComment: 'birdora-e2e:other-sentinel-value' },
      { serverAddress: '203.0.113.8' },
      { serverPort: 5432 },
      { isSuperuser: true },
      { canCreateDatabase: true },
      { canCreateRole: true },
      { canReplicate: true },
      { canBypassRls: true },
      { canCreateInDatabase: true },
      { canCreateInSchema: true },
      { ownsPublicObjects: true },
      { isMemberOfElevatedRole: true }
    ]) {
      expect(() => assertConnectedE2eDatabaseIdentity({ ...safeIdentity, ...changed }, safeTarget)).toThrow(
        'Refusing database E2E'
      )
    }
  })

  it('queries only database metadata before accepting a live connection', async () => {
    const prisma = { $queryRawUnsafe: vi.fn().mockResolvedValue([safeIdentity]) }
    await expect(verifyConnectedE2eDatabase(prisma, safeTarget)).resolves.toBe(safeIdentity)
    expect(prisma.$queryRawUnsafe).toHaveBeenCalledOnce()
    const query = prisma.$queryRawUnsafe.mock.calls[0][0]
    expect(query.trimStart()).toMatch(/^SELECT\b/)
    expect(query).toContain('current_database()')
    expect(query).toContain('shobj_description')
    expect(query).not.toMatch(/\b(DELETE|UPDATE|INSERT|TRUNCATE|DROP|ALTER)\b/i)
  })

  it('keeps the static guard and live identity check before application import', () => {
    const source = readFileSync(new URL('./api.e2e.test.js', import.meta.url), 'utf8')
    expect(source).not.toMatch(/import\s+.+from\s+['"]\.\.\/src\/(app|db\/prisma)\.js['"]/)
    const configuredGuard = source.indexOf('assertE2eDatabaseSafety(')
    const prismaImport = source.indexOf("import('../src/db/prisma.js')")
    const connectedGuard = source.indexOf('verifyConnectedE2eDatabase(')
    const appImport = source.indexOf("import('../src/app.js')")
    for (const index of [configuredGuard, prismaImport, connectedGuard, appImport]) expect(index).toBeGreaterThanOrEqual(0)
    expect(configuredGuard).toBeLessThan(prismaImport)
    expect(connectedGuard).toBeLessThan(appImport)

    const launcher = readFileSync(new URL('../scripts/run-db-e2e.js', import.meta.url), 'utf8')
    expect(launcher).not.toMatch(/import\s+.+from\s+['"]\.\.\/src\/db\/prisma\.js['"]/)
    const launcherGuard = launcher.indexOf('assertE2eDatabaseSafety(')
    const launcherPrismaImport = launcher.indexOf("import('../src/db/prisma.js')")
    const launcherConnectedGuard = launcher.indexOf('verifyConnectedE2eDatabase(')
    const launcherSpawn = launcher.indexOf('spawn(process.execPath')
    for (const index of [launcherGuard, launcherPrismaImport, launcherConnectedGuard, launcherSpawn]) {
      expect(index).toBeGreaterThanOrEqual(0)
    }
    expect(launcherGuard).toBeLessThan(launcherPrismaImport)
    expect(launcherConnectedGuard).toBeLessThan(launcherSpawn)
  })

  it('fails closed in a separate preflight process without starting Vitest', () => {
    const serverRoot = fileURLToPath(new URL('../', import.meta.url))
    const launcher = fileURLToPath(new URL('../scripts/run-db-e2e.js', import.meta.url))
    const child = spawnSync(
      process.execPath,
      [launcher],
      {
        cwd: serverRoot,
        env: {
          ...process.env,
          BIRDORA_E2E_ALLOW_DB: 'process-guard-must-fail',
          BIRDORA_E2E_DB_NAME: '',
          BIRDORA_E2E_DB_USER: '',
          BIRDORA_E2E_DB_SENTINEL: '',
          DATABASE_URL: ''
        },
        encoding: 'utf8',
        timeout: 15000
      }
    )

    const output = `${child.stdout || ''}\n${child.stderr || ''}`
    expect(child.error).toBeUndefined()
    expect(child.status).not.toBe(0)
    expect(output).toContain('Refusing database E2E: set BIRDORA_E2E_ALLOW_DB=true')
    expect(output).not.toContain('RUN  v')
    expect(output).not.toContain('src/db/prisma.js')
    expect(output).not.toContain('@prisma/client did not initialize')
  })

  it('never includes URL credentials or sentinel values in failure messages', () => {
    const password = 'do-not-print-this-password'
    const sentinel = 'do-not-print-this-sentinel'
    let message = ''
    try {
      assertE2eDatabaseSafety({
        ...safeConfig,
        databaseUrl: `postgresql://birdora_e2e:${password}@localhost/birdora`,
        expectedSentinel: sentinel
      })
    } catch (error) {
      message = error.message
    }
    expect(message).not.toContain(password)
    expect(message).not.toContain(sentinel)
  })
})
