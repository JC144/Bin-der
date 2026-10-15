import path from 'node:path'

let sessionRoot: string | null = null

export function setSessionRoot(root: string): void {
  sessionRoot = path.resolve(root)
}

export function getSessionRoot(): string | null {
  return sessionRoot
}

/**
 * True only when p is the session root itself or strictly inside it.
 * Everything file-related in main goes through this check so a compromised
 * renderer still cannot reach outside the folder the user picked.
 */
export function isInsideRoot(p: string): boolean {
  if (!sessionRoot) return false
  const resolved = path.resolve(p)
  const rel = path.relative(sessionRoot, resolved)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

export function assertInsideRoot(p: string): string {
  if (!isInsideRoot(p)) throw new Error(`Path outside of session folder: ${p}`)
  return path.resolve(p)
}
