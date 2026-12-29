import jwt from 'jsonwebtoken'

/**
 * Determine effective role for a user.
 * Uses comma-separated ADMIN_EMAILS (or single ADMIN_EMAIL) as the single source of truth.
 */
export function resolveRole(email?: string | null, dbRole?: string): string {
  const rawList = process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || ''
  const allowlist = rawList
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

  if (allowlist.length > 0) {
    const normalized = email?.trim().toLowerCase() || ''
    return allowlist.includes(normalized) ? 'admin' : 'buyer'
  }
  return dbRole || 'buyer'
}

export function isAdmin(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null
  try {
    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string
      email?: string
      role: string
    }
    const effectiveRole = resolveRole(decoded.email, decoded.role)
    if (effectiveRole !== 'admin') return null
    return { ...decoded, role: effectiveRole }
  } catch {
    return null
  }
}

export function getUser(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null
  try {
    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: string
      email: string
      role: string
    }
    return decoded
  } catch {
    return null
  }
}