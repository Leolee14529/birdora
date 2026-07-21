import 'dotenv/config'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  assertE2eDatabaseSafety,
  verifyConnectedE2eDatabase
} from '../tests/helpers/e2e-database-guard.js'

const e2eTarget = assertE2eDatabaseSafety({
  optIn: process.env.BIRDORA_E2E_ALLOW_DB,
  databaseUrl: process.env.DATABASE_URL,
  expectedDatabaseName: process.env.BIRDORA_E2E_DB_NAME,
  expectedDatabaseUser: process.env.BIRDORA_E2E_DB_USER,
  expectedSentinel: process.env.BIRDORA_E2E_DB_SENTINEL
})

const { default: prisma } = await import('../src/db/prisma.js')
const preflightErrors = []
try {
  await verifyConnectedE2eDatabase(prisma, e2eTarget)
} catch (error) {
  preflightErrors.push(error)
}
try {
  await prisma.$disconnect()
} catch (error) {
  preflightErrors.push(error)
}
if (preflightErrors.length) {
  throw new AggregateError(preflightErrors, 'Database E2E preflight failed')
}

const serverRoot = fileURLToPath(new URL('../', import.meta.url))
const vitestEntry = fileURLToPath(new URL('../node_modules/vitest/vitest.mjs', import.meta.url))
const child = spawn(process.execPath, [vitestEntry, 'run', 'tests/api.e2e.test.js'], {
  cwd: serverRoot,
  env: { ...process.env, BIRDORA_E2E_PREFLIGHT_PASSED: 'true' },
  stdio: 'inherit'
})

const exitCode = await new Promise((resolve, reject) => {
  child.once('error', reject)
  child.once('exit', (code, signal) => {
    if (signal) reject(new Error(`Database E2E process terminated by signal ${signal}`))
    else resolve(code ?? 1)
  })
})

process.exitCode = exitCode
