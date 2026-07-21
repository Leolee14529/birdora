const ALLOWED_PROTOCOLS = new Set(['postgres:', 'postgresql:'])
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])
const TEST_IDENTIFIER = /(^|[-_])(test|testing|e2e|ci)([-_]|$)/i
const PRODUCTION_IDENTIFIER = /(^|[-_])(prod|production)([-_]|$)/i
const BLOCKED_PRODUCTION_DATABASES = new Set(['birdora', 'birdora_prod', 'birdora_production'])
const BLOCKED_PRODUCTION_HOSTS = new Set(['api.birdai-glasses.com', 'birdai-glasses.com'])
const SENTINEL_PATTERN = /^[A-Za-z0-9_-]{16,128}$/

const DATABASE_IDENTITY_QUERY = `
  SELECT
    current_database() AS "databaseName",
    current_user AS "databaseUser",
    current_schema() AS "databaseSchema",
    shobj_description(databases.oid, 'pg_database') AS "databaseComment",
    inet_server_addr()::text AS "serverAddress",
    inet_server_port() AS "serverPort",
    roles.rolsuper AS "isSuperuser",
    roles.rolcreatedb AS "canCreateDatabase",
    roles.rolcreaterole AS "canCreateRole",
    roles.rolreplication AS "canReplicate",
    roles.rolbypassrls AS "canBypassRls",
    has_database_privilege(current_user, current_database(), 'CREATE') AS "canCreateInDatabase",
    has_schema_privilege(current_user, 'public', 'CREATE') AS "canCreateInSchema",
    EXISTS (
      SELECT 1
      FROM pg_class AS objects
      JOIN pg_namespace AS namespaces ON namespaces.oid = objects.relnamespace
      WHERE namespaces.nspname = 'public'
        AND objects.relkind IN ('r', 'p', 'S', 'v', 'm', 'f')
        AND objects.relowner = roles.oid
    ) AS "ownsPublicObjects",
    EXISTS (
      SELECT 1
      FROM pg_roles AS elevated
      WHERE elevated.oid <> roles.oid
        AND pg_has_role(current_user, elevated.oid, 'MEMBER')
        AND (
          elevated.rolsuper
          OR elevated.rolcreatedb
          OR elevated.rolcreaterole
          OR elevated.rolreplication
          OR elevated.rolbypassrls
          OR elevated.oid = databases.datdba
          OR EXISTS (
            SELECT 1
            FROM pg_namespace AS owned_namespaces
            WHERE owned_namespaces.nspname = 'public'
              AND owned_namespaces.nspowner = elevated.oid
          )
          OR EXISTS (
            SELECT 1
            FROM pg_class AS owned_objects
            JOIN pg_namespace AS object_namespaces ON object_namespaces.oid = owned_objects.relnamespace
            WHERE object_namespaces.nspname = 'public'
              AND owned_objects.relowner = elevated.oid
          )
        )
    ) AS "isMemberOfElevatedRole"
  FROM pg_database AS databases
  JOIN pg_roles AS roles ON roles.rolname = current_user
  WHERE databases.datname = current_database()
`

function fail(message) {
  throw new Error(`Refusing database E2E: ${message}`)
}

function decodeUrlPart(value, field) {
  try {
    return decodeURIComponent(value).trim()
  } catch {
    fail(`DATABASE_URL contains an invalid ${field}`)
  }
}

function hasTestIdentifier(value) {
  return TEST_IDENTIFIER.test(value) && !PRODUCTION_IDENTIFIER.test(value)
}

function normalizeHostname(hostname) {
  return hostname.toLowerCase().replace(/\.$/, '')
}

function normalizeServerAddress(address) {
  const value = typeof address === 'string' ? address.toLowerCase() : ''
  return value.startsWith('::ffff:') ? value.slice('::ffff:'.length) : value
}

/**
 * Validate the configured target before importing Prisma or the application.
 * Only an explicitly named local test database and dedicated test role pass.
 * Error messages deliberately omit URLs, credentials, and the sentinel value.
 */
export function assertE2eDatabaseSafety({
  optIn,
  databaseUrl,
  expectedDatabaseName,
  expectedDatabaseUser,
  expectedSentinel
} = {}) {
  if (optIn !== 'true') fail('set BIRDORA_E2E_ALLOW_DB=true to opt in explicitly')

  const expectedName = typeof expectedDatabaseName === 'string' ? expectedDatabaseName.trim() : ''
  if (!expectedName || !hasTestIdentifier(expectedName)) {
    fail('BIRDORA_E2E_DB_NAME must name a dedicated test database')
  }

  const expectedUser = typeof expectedDatabaseUser === 'string' ? expectedDatabaseUser.trim() : ''
  if (!expectedUser || !hasTestIdentifier(expectedUser)) {
    fail('BIRDORA_E2E_DB_USER must name a dedicated test role')
  }

  const sentinel = typeof expectedSentinel === 'string' ? expectedSentinel.trim() : ''
  if (!SENTINEL_PATTERN.test(sentinel)) {
    fail('BIRDORA_E2E_DB_SENTINEL must be an environment-specific value of 16-128 safe characters')
  }

  let parsed
  try {
    parsed = new URL(databaseUrl)
  } catch {
    fail('DATABASE_URL must be a valid PostgreSQL URL')
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) fail('DATABASE_URL must use PostgreSQL')
  if (parsed.search || parsed.hash) {
    fail('DATABASE_URL query parameters and fragments are not allowed for database E2E')
  }

  const hostname = normalizeHostname(parsed.hostname)
  if (
    BLOCKED_PRODUCTION_HOSTS.has(hostname) ||
    hostname.endsWith('.birdai-glasses.com')
  ) {
    fail('DATABASE_URL points to a blocked production host')
  }
  if (!LOOPBACK_HOSTS.has(hostname)) {
    fail('DATABASE_URL host must be a loopback address for database E2E')
  }

  const databaseName = decodeUrlPart(parsed.pathname.replace(/^\/+/, ''), 'database name')
  const databaseUser = decodeUrlPart(parsed.username, 'database user')
  const normalizedDatabaseName = databaseName.toLowerCase()
  if (
    BLOCKED_PRODUCTION_DATABASES.has(normalizedDatabaseName) ||
    PRODUCTION_IDENTIFIER.test(normalizedDatabaseName)
  ) {
    fail('DATABASE_URL points to a blocked production database')
  }
  if (!hasTestIdentifier(databaseName)) {
    fail('DATABASE_URL database name must include a dedicated test identifier')
  }
  if (databaseName !== expectedName) {
    fail('DATABASE_URL database name does not match BIRDORA_E2E_DB_NAME')
  }
  if (!hasTestIdentifier(databaseUser) || databaseUser !== expectedUser) {
    fail('DATABASE_URL database user does not match the dedicated BIRDORA_E2E_DB_USER')
  }

  const serverPort = Number(parsed.port || 5432)
  if (!Number.isSafeInteger(serverPort) || serverPort < 1 || serverPort > 65535) {
    fail('DATABASE_URL contains an invalid server port')
  }

  return {
    hostname,
    databaseName,
    databaseUser,
    databaseSchema: 'public',
    databaseComment: `birdora-e2e:${sentinel}`,
    serverPort
  }
}

/**
 * Re-check the identity reported by PostgreSQL before any cleanup or write.
 */
export function assertConnectedE2eDatabaseIdentity(identity, expected) {
  if (!identity || identity.databaseName !== expected.databaseName) {
    fail('connected database name failed identity verification')
  }
  if (identity.databaseUser !== expected.databaseUser) {
    fail('connected database role failed identity verification')
  }
  if (identity.databaseSchema !== expected.databaseSchema) {
    fail('connected database schema failed identity verification')
  }
  if (identity.databaseComment !== expected.databaseComment) {
    fail('connected database sentinel failed identity verification')
  }
  if (!LOOPBACK_HOSTS.has(normalizeServerAddress(identity.serverAddress))) {
    fail('connected database server is not loopback')
  }
  if (Number(identity.serverPort) !== expected.serverPort) {
    fail('connected database port failed identity verification')
  }
  if (
    identity.isSuperuser !== false ||
    identity.canCreateDatabase !== false ||
    identity.canCreateRole !== false ||
    identity.canReplicate !== false ||
    identity.canBypassRls !== false ||
    identity.canCreateInDatabase !== false ||
    identity.canCreateInSchema !== false ||
    identity.ownsPublicObjects !== false ||
    identity.isMemberOfElevatedRole !== false
  ) {
    fail('connected database role is over-privileged for E2E')
  }
  return identity
}

export async function verifyConnectedE2eDatabase(prismaClient, expected) {
  const rows = await prismaClient.$queryRawUnsafe(DATABASE_IDENTITY_QUERY)
  if (!Array.isArray(rows) || rows.length !== 1) fail('connected database identity is unavailable')
  return assertConnectedE2eDatabaseIdentity(rows[0], expected)
}
