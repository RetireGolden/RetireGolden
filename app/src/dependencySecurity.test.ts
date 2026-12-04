import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))

describe('dependency security', () => {
  it('excludes vulnerable lockfile versions', () => {
    const lock = readFileSync(new URL('../../pnpm-lock.yaml', import.meta.url), 'utf8')
    const versions = [...lock.matchAll(/^ {2}(cross-spawn|minimatch)@(\d+)\.(\d+)\.(\d+):/gm)]
    for (const [, name, majorText, minorText, patchText] of versions) {
      const [major, minor, patch] = [majorText, minorText, patchText].map(Number)
      const version = `${name}@${major}.${minor}.${patch}`
      if (name === 'cross-spawn') {
        expect(major > 7 || (major === 7 && (minor > 1 || (minor === 1 && patch >= 1))), version).toBe(true)
      }
      if (name === 'minimatch') {
        const vulnerable = (major >= 7 && major < 11) ||
          (major === 11 && minor === 0 && (patch === 0 || (patch >= 6 && patch < 10)))
        expect(vulnerable, version).toBe(false)
      }
    }
  })

  it('limits temporary release-age exemptions to the approved packages', () => {
    // Ask pnpm to parse its configuration, including all valid YAML layouts.
    const output = execFileSync('pnpm', ['config', 'get', 'minimumReleaseAgeExclude', '--json'], { cwd: root, encoding: 'utf8' })
    const entries: unknown = output.trim() ? JSON.parse(output) : []
    if (entries == null) return
    expect(Array.isArray(entries)).toBe(true)
    for (const entry of entries as unknown[]) {
      expect(['cross-spawn', 'minimatch']).toContain(entry)
    }
  })
})
