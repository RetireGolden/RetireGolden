import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))
function parseExemptions(output: string): unknown {
  const value = output.trim()
  return !value || value === 'undefined' ? [] : (JSON.parse(value) ?? [])
}

function readExemptions(cwd: string): unknown {
  const output = execFileSync('pnpm', ['config', 'get', 'minimumReleaseAgeExclude', '--json'], { cwd, encoding: 'utf8' })
  return parseExemptions(output)
}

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
        expect(major > 11 || (major === 11 && (minor > 0 || patch >= 25)), version).toBe(true)
      }
    }
    const globMatches = [...lock.matchAll(/^ {2}'@isaacs\/nonrecursive-glob-match@(\d+)\.(\d+)\.(\d+)':/gm)]
    // GHSA-69rp-mmxg-f33g is fixed in 1.1.11. Revisit this check if minimatch drops the dependency.
    expect(globMatches.length, 'missing @isaacs/nonrecursive-glob-match lockfile entry').toBeGreaterThan(0)
    for (const [, majorText, minorText, patchText] of globMatches) {
      const [major, minor, patch] = [majorText, minorText, patchText].map(Number)
      const version = `@isaacs/nonrecursive-glob-match@${major}.${minor}.${patch}`
      expect(major > 1 || (major === 1 && (minor > 1 || (minor === 1 && patch >= 11))), version).toBe(true)
    }
  })

  it('has no release-age exemptions', () => {
    expect(readExemptions(root)).toEqual([])
  })

  it('reads release-age exemptions from workspace configuration', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dependency-security-'))
    try {
      const workspace = join(dir, 'pnpm-workspace.yaml')
      writeFileSync(workspace, 'packages: []\n')
      expect(readExemptions(dir)).toEqual([])
      writeFileSync(workspace, 'packages: []\nminimumReleaseAgeExclude:\n  - example@1.0.0\n')
      expect(readExemptions(dir)).toEqual(['example@1.0.0'])
      expect(parseExemptions('null')).toEqual([])
      expect(parseExemptions('undefined')).toEqual([])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
