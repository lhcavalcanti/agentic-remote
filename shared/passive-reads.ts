/** A node reads a session without opening it, as `?passive=1` asks, from this version on. */
const PASSIVE_READS_SINCE = [1, 15, 1]

// The pattern semver.org gives, with the prerelease as its fourth group.
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-z-][\da-z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-z-][\da-z-]*))*))?(?:\+[\da-z-]+(?:\.[\da-z-]+)*)?$/i

/** Whether a node of this version reads passively; one that is not recognized may not. */
export function versionReadsPassively(version: string | undefined): boolean {
  const [, major, minor, patch, prerelease] = semver.exec(version ?? '') ?? []
  if (major === undefined) return false
  const parts = [major, minor, patch].map(Number)
  const differs = parts.findIndex((part, index) => part !== PASSIVE_READS_SINCE[index])
  return differs < 0 ? prerelease === undefined : parts[differs]! > PASSIVE_READS_SINCE[differs]!
}
