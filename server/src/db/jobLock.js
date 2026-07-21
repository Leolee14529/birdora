import { Client } from 'pg'
import config from '../config/index.js'

const CLEANUP_LOCK_NAMESPACE = 424_973
const CLEANUP_LOCK_ID = 20_260_722

/**
 * Hold a PostgreSQL session advisory lock without keeping a transaction open
 * while object storage calls run. A crashed process releases the lock with its
 * database connection; row-level media claims remain the idempotency fence.
 */
export async function withCleanupJobLock(work, {
  createClient = () => new Client({
    connectionString: config.databaseUrl,
    application_name: 'birdora-cleanup-lock',
    connectionTimeoutMillis: 5_000
  })
} = {}) {
  const client = createClient()
  let acquired = false
  try {
    await client.connect()
    const result = await client.query(
      'SELECT pg_try_advisory_lock($1::integer, $2::integer) AS acquired',
      [CLEANUP_LOCK_NAMESPACE, CLEANUP_LOCK_ID]
    )
    acquired = result.rows[0]?.acquired === true
    if (!acquired) return { acquired: false, value: null }
    return { acquired: true, value: await work() }
  } finally {
    if (acquired) {
      await Promise.resolve(client.query(
        'SELECT pg_advisory_unlock($1::integer, $2::integer)',
        [CLEANUP_LOCK_NAMESPACE, CLEANUP_LOCK_ID]
      )).catch(() => {})
    }
    await Promise.resolve(client.end()).catch(() => {})
  }
}
