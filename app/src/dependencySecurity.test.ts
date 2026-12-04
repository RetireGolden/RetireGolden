import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')

describe('dependency security', () => {
  it('excludes vulnerable lockfile versions', () => {
    const lock = readFileSync(resolve(root, 'pnpm-lock.yaml'), 'utf8')
    const versions = [...lock.matchAll(/^ {2}(cross-spawn|minimatch)@(\d+)\.(\d+)\.(\d+):/gm)]
    expect(versions.some((m) => m[1] === 'cross-spawn' && m[2] === '7')).toBe(true)
    expect(versions.some((m) => m[1] === 'minimatch' && m[2] === '11')).toBe(true)
    for (const [, name, major, minor, patch] of versions) {
      if (name === 'cross-spawn') {
        expect(Number(major) > 7 || (Number(major) === 7 &&
          (Number(minor) > 1 || (Number(minor) === 1 && Number(patch) >= 1)))).toBe(true)
      }
      if (name === 'minimatch' && Number(major) === 11 && Number(minor) === 0) {
        expect(Number(patch) < 6 || Number(patch) >= 10).toBe(true)
      }
    }
  })

  it('limits the temporary release-age exemptions to the approved packages', () => {
    const config = readFileSync(resolve(root, 'pnpm-workspace.yaml'), 'utf8')
    const block = config.match(/^minimumReleaseAgeExclude:\s*\n((?: {2}- .*\n)+)/m)
    expect(block).not.toBeNull()
    expect([...block![1].matchAll(/^ {2}- ['"]?([^'"\s]+)['"]?\s*$/gm)].map((m) => m[1]).sort())
      .toEqual(['cross-spawn', 'minimatch'])
  })
})
