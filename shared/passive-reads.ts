/** A node reads a session without opening it, as `?passive=1` asks, from this version on. */
const PASSIVE_READS_SINCE = [1, 15, 1]

/** Whether a node of this version reads passively; one that is not recognized may not. */
export function versionReadsPassively(version: string | undefined): boolean {
  const parts = version?.match(/^(\d+)\.(\d+)\.(\d+)(?:-[\da-z.-]+)?(?:\+[\da-z.-]+)?$/i)?.slice(1).map(Number)
  if (!parts) return false
  const differs = parts.findIndex((part, index) => part !== PASSIVE_READS_SINCE[index])
  return differs < 0 || parts[differs]! > PASSIVE_READS_SINCE[differs]!
}
