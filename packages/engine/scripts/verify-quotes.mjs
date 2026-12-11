#!/usr/bin/env node
/**
 * Quote-fidelity verifier for the tax rule registry.
 *
 * `TaxRuleAuthority.quotedText` promises *character-exact operative language,
 * quoted rather than paraphrased*. That promise is the registry's entire value:
 * the quote is what a preparer is shown when they ask why a number came out the
 * way it did. Nothing in the repo checks it. The conformance suite
 * (`taxRuleRegistry.conformance.test.ts`) verifies publisher tier, quote
 * *presence*, and error direction, but it cannot fetch a source, so quote
 * *fidelity* has had no guard at all — and a fluent sentence that appears
 * nowhere in the cited document passes conformance and human review alike.
 *
 * This script fetches every distinct `authority[].url`, normalises source and
 * quote the same way, and asserts three things:
 *
 *   1. Every segment of an elided quote (one containing `...` or `…`) is
 *      present in the source, judged by the same ladder as a whole quote — so
 *      an elided quote earns ELISION-EXACT at rung 0 and ELISION-PUNCTUATION
 *      beyond it, exactly mirroring EXACT and PUNCTUATION. It is deliberately
 *      not held to a stricter standard than an unelided quote: the elision
 *      markers say text was dropped, they do not promise the remaining spans
 *      were transcribed more carefully. What this catches is a *broken*
 *      elision — a quote that dropped text without saying so.
 *   2. After the punctuation ladder below, the quote is still a substring.
 *      The ladder folds away differences in how publishers *render* the same
 *      characters (see HOST_CONVENTIONS); what survives it is a difference in
 *      the words. This is the check that isolates absent passages and
 *      unmarked truncations.
 *   3. A source that cannot be fetched fails loudly. It is never skipped.
 *      Silence here is how an unverifiable citation stays unverified forever.
 *
 * It asserts nothing else. In particular it does NOT fold away the registry's
 * own rewrites of the source ("$6,000" written as "6,000 dollar amount", a possessive
 * `'s` dropped, a contraction expanded). Those are alterations of the text, not
 * differences in rendering, and the field's contract forbids them — so they are
 * reported, with a diagnosis showing exactly where the quote leaves the source.
 *
 * ── Why this is not in CI ────────────────────────────────────────────────────
 * Two reasons, both fatal to a build gate:
 *   - It needs the network, and the engine is deliberately network-free.
 *   - uscode.house.gov and law.cornell.edu are *mirrors*, and they lag
 *     amendments. A red build would sometimes mean "Congress moved faster than
 *     the mirror", which is not a signal a build should carry. When a quote
 *     fails only because the mirror predates the amendment, the fix is to wait
 *     or re-cite — not to change the quote.
 * Run it by hand after touching the registry, and on the annual re-verification
 * pass (DOCS/maintenance-schedule.md).
 *
 * ── Why it lives in scripts/ ────────────────────────────────────────────────
 * `eslint.config.js` bans `fetch` inside `src/**` to keep the engine pure. A
 * verifier that reaches the network cannot live in the package's runtime
 * surface, so it lives here, beside the other maintenance scripts, and never
 * ships (package.json `files` covers dist/ and schema/ only).
 *
 * Run:  pnpm verify:quotes                (repo root, or --filter @retiregolden/engine)
 *       node packages/engine/scripts/verify-quotes.mjs --help
 *
 * Full documentation, including how to read each verdict:
 * DOCS/operations/quote-fidelity.md
 */
// Side-effect import: registers the `./x.js` -> `./x.ts` resolve hook that lets
// loadRegistry below read the registry source without a prior build.
import './typescript-source-resolution.mjs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const scriptDir = dirname(fileURLToPath(import.meta.url))
const pkgDir = resolve(scriptDir, '..')

/**
 * Identifies the verifier honestly while staying inside the `Mozilla/5.0
 * (compatible; ...)` shape. eCFR serves a ~10 kB stub instead of the regulation
 * to user agents outside that shape, which would turn every eCFR quote into a
 * false "absent passage" — the exact failure mode this script exists to catch.
 */
const USER_AGENT =
  'Mozilla/5.0 (compatible; RetireGolden-quote-verifier/1.0; +https://github.com/RetireGolden/RetireGolden)'

/**
 * Retry identity for official hosts whose perimeter rejects the transparent
 * identity above. Grounded 2026-08-29: robots.txt on www.ssa.gov,
 * www.nysenate.gov and www.tn.gov each permits crawling the cited paths
 * (tn.gov is a blanket `Allow: /`), so a 401/403/406 from those perimeters is
 * an over-broad client-fingerprint rule contradicting the host's own stated
 * crawl policy, not an expressed refusal to be read. The verifier therefore
 * identifies itself honestly FIRST and only after an explicit rejection
 * retries once as a mainstream browser. Every row verified through the retry
 * carries `fetchProfile: 'browserFallback'` in the committed ledger, so the
 * retry is disclosed, never silent. eCFR is the counterexample that keeps the
 * attempt order fixed: it serves the full regulation only to the
 * compatible-bot shape, so the transparent identity must stay first.
 */
const BROWSER_FALLBACK_UA =
  // A point-in-time mainstream identity (Chrome 128, captured 2026-08); it
  // only needs to look like a current browser, and moves when it stops doing so.
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36'

/** Statuses that mean "this client identity was refused" — worth one retry. */
const FALLBACK_STATUSES = new Set([401, 403, 406])

/**
 * Hosts admitted to the retry, one by one, each with its robots.txt read
 * first. Admission requires an official publisher whose robots policy permits
 * the cited paths while its perimeter still refuses the transparent identity.
 * www.jct.gov is deliberately NOT here: its HTML pages run an interactive
 * challenge and the documented stance — report UNFETCHABLE, never work around
 * it — stands. Its getattachment PDF downloads are not challenged and need no
 * retry.
 *
 * 2026-09-05: www.michigan.gov — robots.txt wildcard group excludes only
 * /rss/, /podcast/, /emichigan/, /minewswire/; cited Treasury paths RAB
 * 2026-1 and 2026 Form 446 Guide are not excluded, yet the transparent
 * identity received 403 on both. Exact host only (not apex michigan.gov or
 * legislature.mi.gov).
 */
const FALLBACK_HOSTS = new Set(['www.ssa.gov', 'www.michigan.gov'])

/**
 * Cache meta marker for the redirect-same-host fetch policy. Browser-fallback
 * entries written before this version are refetched so an old retry that
 * followed a redirect off the approved host cannot replay as evidence.
 */
export const FETCH_POLICY_VERSION = 'redirect-same-host-v1'

/**
 * Whether a refused transparent fetch on an allowlisted host may earn the one
 * disclosed browser retry. The original and final URLs must stay on the same
 * approved HTTPS host with no scheme downgrade and no embedded credentials.
 * Honest transparent successes are not gated here — cross-host redirects that
 * serve 200 stay accepted; this guard only blocks retry when the refusal
 * happened after leaving the cited host.
 *
 * @param {string} originalUrl
 * @param {string} finalUrl
 * @returns {{ ok: true } | { ok: false, reason: string }}
 */
export function sameApprovedFetchHost(originalUrl, finalUrl) {
  if (!finalUrl) {
    return { ok: false, reason: 'redirect response has no final URL' }
  }
  try {
    const original = new URL(originalUrl)
    const final = new URL(finalUrl)
    if (original.protocol !== 'https:') {
      return { ok: false, reason: `source URL must be HTTPS, not ${original.protocol}` }
    }
    if (original.username || original.password) {
      return { ok: false, reason: 'source URL carries credentials' }
    }
    if (final.protocol !== 'https:') {
      return { ok: false, reason: `redirect downgraded scheme to ${final.protocol}` }
    }
    if (final.username || final.password) {
      return { ok: false, reason: 'redirect URL carries credentials' }
    }
    if (final.host !== original.host) {
      return { ok: false, reason: `redirect landed on unapproved host ${final.host}` }
    }
    return { ok: true }
  } catch {
    return { ok: false, reason: 'malformed URL in redirect check' }
  }
}

/**
 * Whether a refused response earns the one disclosed browser-identity retry.
 * Pure so the ladder's gate is testable offline.
 *
 * @param {string} host
 * @param {number} status
 */
export function fallbackEligible(host, status) {
  return FALLBACK_HOSTS.has(host) && FALLBACK_STATUSES.has(status)
}

/** Public government servers. Serialise requests and space them out. */
const DEFAULT_DELAY_MS = 1200
const FETCH_TIMEOUT_MS = 45_000

/**
 * A fetched HTML page yielding less text than this is SUSPECT — usually a
 * shell, a bot challenge, or an error page dressed as a 200, but sometimes a
 * genuinely tiny document (a repealed chapter's page is one line). Suspect
 * pages keep their variants and are judged per quote: a match verifies (with
 * a stub disclosure in the detail), a miss reports UNFETCHABLE rather than
 * ABSENT — assertion 3, and the reason a stub can never accuse the registry.
 */
const MIN_SOURCE_TEXT_CHARS = 2000

/**
 * Upper bound on a fetched body. The largest source this registry cites is
 * the enrolled OBBBA text at about 1.2 MB, so 32 MB is far above anything
 * legitimate and still small enough that a runaway redirect cannot exhaust
 * memory and abort the run before a ledger is printed.
 */
const MAX_SOURCE_BYTES = 32 * 1024 * 1024

/** Bodies that are a challenge or block page regardless of status code. */
const BLOCK_MARKERS =
  /Just a moment\.\.\.|challenges\.cloudflare\.com|Access Denied|Request unsuccessful|Pardon Our Interruption/i

// ─── Per-host rendering conventions ──────────────────────────────────────────
// In their own module because a test imports them: `HOST_CONVENTIONS` is
// reproduced as a table in DOCS/operations/quote-fidelity.md, and
// `src/rules/quoteFidelityDocs.test.ts` is what keeps the two saying the same
// thing. This file cannot be that import — it is a program, and importing it
// would run a hundred-request verification pass. See host-conventions.mjs.
import { HOST_CONVENTIONS } from './host-conventions.mjs'

// ─── The punctuation ladder ──────────────────────────────────────────────────
/**
 * Cumulative normalisations, weakest first. A quote is tested at each rung in
 * order and reported at the *first* rung that matches, so the reported rung is
 * the minimal transformation needed — which is the diagnosis.
 *
 * Every rung folds a difference in how a publisher *renders* a character, never
 * a difference in words. Each `why` names the host convention that forces it.
 *
 * @typedef {object} Rung
 * @property {string} name
 * @property {string} why
 * @property {(s: string, isPdf?: boolean) => string} apply Applied to this rung only; rungs
 *   compose in order. `isPdf` is passed to every rung and used by `section-sign`, which folds
 *   only against a PDF because extraction destroys the glyph there and does not elsewhere.
 */
/** @type {readonly Rung[]} */
const LADDER = Object.freeze([
  {
    name: 'exact',
    // Not "no transformation" — `ladderTo` collapses runs of whitespace and
    // trims at EVERY depth including this one, so the honest description is
    // "nothing beyond the whitespace baseline". That baseline is unavoidable
    // rather than a concession: source text is reconstructed from markup, where
    // a newline and an indent between two tags carry no meaning, and refusing
    // to collapse would fail every quote that spans a line break in the HTML.
    // It is named here because a rung that folds something while claiming to
    // fold nothing is the same species of overstatement this tool exists to
    // catch.
    why: 'Nothing beyond the whitespace baseline every rung shares. The contract the field states.',
    apply: (s) => s,
  },
  {
    name: 'apostrophe',
    why: 'LII and most irs.gov pages render the possessive U+2019; uscode, govinfo and eCFR render U+0027.',
    apply: (s) => s.replace(/[‘’\u02bc\u2032`]/g, "'"),
  },
  {
    name: 'quote-marks',
    why: 'LII wraps statutory defined terms in curly U+201C/U+201D; uscode, govinfo and eCFR use U+0022.',
    apply: (s) => s.replace(/[“”\u2033]/g, '"'),
  },
  {
    name: 'dashes',
    why: 'The same structural dash is U+2014 on LII/govinfo/eCFR and canonical US Code pages; legacy US Code pages use U+002D.',
    apply: (s) => s.replace(/[\u2014\u2013\u2212\u2010\u2011]/g, '-'),
  },
  {
    name: 'dash-spacing',
    why: 'Sources set the structural dash tight ("the sum of—(A)"); registry quotes commonly write " - ".',
    apply: (s) => s.replace(/\s*-\s*/g, '-'),
  },
  {
    name: 'spaces',
    why: 'HTML sources emit U+00A0 and friends inside statutory text; they survive entity decoding.',
    // U+00A0 no-break, U+2002 en, U+2003 em, U+2007 figure, U+2009 thin,
    // U+202F narrow no-break. Escaped because the literal forms are invisible.
    apply: (s) => s.replace(/[\u00a0\u2002\u2003\u2007\u2009\u202f]/g, ' '),
  },
  {
    name: 'fractions',
    why: 'uscode sets "age 59½" (U+00BD, tight), eCFR sets "age 70 1⁄2" (U+2044, spaced), PDFs yield "701/2".',
    apply: (s) =>
      s
        .replace(/½/g, ' 1/2')
        .replace(/¼/g, ' 1/4')
        .replace(/¾/g, ' 3/4')
        .replace(/⅓/g, ' 1/3')
        .replace(/⅔/g, ' 2/3')
        .replace(/(\d)\s*\u2044\s*(\d)/g, '$1/$2')
        // pdftotext renders "age 70½" as "age 701/2"; re-separate the whole
        // number so it lines up with the spaced form every quote uses.
        .replace(/(\d)(1\/2|1\/4|3\/4|1\/3|2\/3)\b/g, '$1 $2'),
  },
  {
    name: 'section-sign',
    why: 'PDF extraction destroys §. On an HTML source a quote that spells it out has rewritten a word, so this rung does not apply there.',
    apply: (s, isPdf) => (isPdf ? s.replace(/§§/g, 'sections').replace(/§/g, 'section') : s),
  },
  {
    name: 'case',
    why: 'A quote that begins mid-sentence is commonly lowercased to fit the sentence it is dropped into.',
    apply: (s) => s.toLowerCase(),
  },
  {
    name: 'whitespace',
    why:
      'Tag stripping and PDF reflow insert or drop spaces that were never in the text (LII yields ' +
      '"IRA owner s", govinfo yields "re tirement"). After every other rung, spacing is positional noise.',
    apply: (s) => s.replace(/\s+/g, ''),
  },
])

/**
 * Run after the ladder and after the truncation probe, never before: deleting
 * terminal punctuation would hide an unmarked truncation, which is a finding,
 * not noise. It strips the mark from both texts, so what it catches is a comma,
 * period, semicolon or colon that one side carries *inside* the passage and the
 * other does not. Which side that is, it cannot tell — in practice it is the
 * quote, as in IRC 72(t)(10)(A), where the registry writes `whichever is
 * earlier, for age 55` and the statute has `"whichever is earlier" for
 * "age 55"`.
 */
/**
 * Which terminal character the truncation probe actually removed. Reported
 * rather than assumed: the probe strips any of . ; : , and calling every one of
 * them a period misdescribes a quote that ended on a semicolon — the same
 * confident-but-wrong detail this tool exists to catch in the registry.
 *
 * @param {readonly string[]} segments
 * @returns {string}
 */
function terminalCut(segments) {
  const names = { '.': 'period', ';': 'semicolon', ':': 'colon', ',': 'comma' }
  const cuts = segments.flatMap((s) => [...(s.match(/[.;:,]+$/)?.[0] ?? '')])
  const distinct = [...new Set(cuts.map((ch) => names[ch] ?? ch))]
  if (distinct.length === 0) return 'punctuation mark'
  return distinct.length === 1 ? distinct[0] : distinct.join('/')
}

const strayPunctuation = (s) => s.replace(/[.,;:]/g, '')

/**
 * Words and digits only. Used *solely* for PDF sources, where extraction
 * destroys §, ½ and every curly character, so a character-level verdict would
 * be an assertion about the extractor rather than about the registry.
 */
const wordsOnly = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

// Whitespace immediately before , ; : ) is a host rendering artifact (uscode.house.gov
// and malegislature.gov emit it when an element boundary precedes the mark), never
// statutory content, so the baseline every rung shares removes it on both sides.
const collapse = (s) => s.replace(/\s+/gu, ' ').replace(/ ([,;:)])/gu, '$1').trim()

/** Zero-width and soft-hyphen characters, which are invisible in both texts. */
const INVISIBLE = /\u00ad|\u200b|\u200c|\u200d|\ufeff/g

/**
 * Apply the ladder cumulatively up to and including `depth`.
 *
 * `isPdf` exists for one rung. Folding `§` into the word "section" is
 * legitimate against a PDF, where extraction genuinely destroys the glyph, and
 * illegitimate against HTML, where every host emits `§` and a quote spelling it
 * out has rewritten a word — the same class as `$6,000` written "6,000 dollar
 * amount", which this tool reports as ABSENT. Applying it everywhere silently
 * downgraded three HTML de-symbolisations from serious to advisory and
 * contradicted the documented contract.
 *
 * @param {string} s
 * @param {number} depth
 * @param {boolean} [isPdf] Whether the text being compared came from a PDF.
 */
function ladderTo(s, depth, isPdf = false) {
  let out = s
  for (let i = 0; i <= depth; i += 1) out = LADDER[i].apply(out, isPdf)
  return collapse(out)
}

const LADDER_FLOOR = LADDER.length - 1
/** The strongest rung that still leaves words separated, for prefix diagnosis. */
const DIAGNOSIS_RUNG = LADDER.findIndex((rung) => rung.name === 'case')

// ─── HTML and PDF text extraction ────────────────────────────────────────────
/**
 * Decode an HTML body using BOM, HTTP `charset`, or a bounded `<meta>` prescan;
 * UTF-8 when nothing is declared. Oregon ORS pages declare windows-1252 and
 * carry cp1252 smart-quote bytes — decoding as UTF-8 yields U+FFFD and false
 * ABSENT verdicts for otherwise exact quotes.
 *
 * @param {Buffer} body
 * @param {string} [contentType]
 * @returns {string}
 */
export function decodeHtmlBody(body, contentType = '') {
  const label = htmlEncodingLabel(body, contentType)
  try {
    return new TextDecoder(label, { fatal: false }).decode(body)
  } catch {
    // Unknown label: preserve the prior UTF-8 default rather than abort the run.
    return body.toString('utf8')
  }
}

/**
 * @param {Buffer} body
 * @param {string} contentType
 * @returns {string}
 */
function htmlEncodingLabel(body, contentType) {
  const bom = bomEncodingLabel(body)
  if (bom) return bom
  const header = charsetFromContentType(contentType)
  if (header) return header
  const meta = charsetFromHtmlMeta(body)
  if (meta) return meta
  return 'utf-8'
}

/** @param {Buffer} body @returns {string | null} */
function bomEncodingLabel(body) {
  if (body.length >= 3 && body[0] === 0xef && body[1] === 0xbb && body[2] === 0xbf) return 'utf-8'
  if (body.length >= 2 && body[0] === 0xfe && body[1] === 0xff) return 'utf-16be'
  if (body.length >= 2 && body[0] === 0xff && body[1] === 0xfe) return 'utf-16le'
  return null
}

/**
 * Normalise a charset token to a `TextDecoder` label. HTML maps iso-8859-1 to
 * windows-1252; unknown tokens return null so the caller can keep sniffing.
 *
 * @param {string} raw
 * @returns {string | null}
 */
function normaliseCharsetLabel(raw) {
  const label = raw.trim().replace(/^['"]|['"]$/g, '').toLowerCase()
  if (label === 'utf8' || label === 'utf-8') return 'utf-8'
  if (label === 'utf-16le' || label === 'utf-16be') return label
  if (label === 'cp1252' || label === 'windows-1252' || label === 'x-cp1252') return 'windows-1252'
  if (label === 'iso-8859-1' || label === 'iso8859-1' || label === 'latin1' || label === 'latin-1') {
    return 'windows-1252'
  }
  return null
}

/** @param {string} contentType @returns {string | null} */
function charsetFromContentType(contentType) {
  const match = /;\s*charset\s*=\s*("([^"]+)"|([^;\s]+))/i.exec(contentType)
  return match ? normaliseCharsetLabel(match[2] ?? match[3]) : null
}

/**
 * @param {string} tagInner attribute text after the `<meta` token
 * @returns {Map<string, string>}
 */
function parseMetaAttributes(tagInner) {
  const attrs = new Map()
  let i = 0
  while (i < tagInner.length) {
    while (i < tagInner.length && /[\t\n\f\r /]/.test(tagInner[i])) i += 1
    if (i >= tagInner.length) break

    const nameStart = i
    while (i < tagInner.length && !/[\t\n\f\r /=]/.test(tagInner[i])) i += 1
    const name = tagInner.slice(nameStart, i).toLowerCase()
    if (!name) break

    while (i < tagInner.length && /[\t\n\f\r /]/.test(tagInner[i])) i += 1
    if (i >= tagInner.length) break
    if (tagInner[i] !== '=') {
      i += 1
      continue
    }

    i += 1
    while (i < tagInner.length && /[\t\n\f\r /]/.test(tagInner[i])) i += 1
    if (i >= tagInner.length) break

    const quote = tagInner[i]
    let value
    if (quote === '"' || quote === "'") {
      i += 1
      const valueStart = i
      while (i < tagInner.length && tagInner[i] !== quote) i += 1
      value = tagInner.slice(valueStart, i)
      if (i < tagInner.length) i += 1
    } else {
      const valueStart = i
      while (i < tagInner.length && !/[\t\n\f\r />]/.test(tagInner[i])) i += 1
      value = tagInner.slice(valueStart, i)
    }
    attrs.set(name, value)
  }
  return attrs
}

/**
 * @param {Map<string, string>} attrs
 * @returns {string | null | undefined} label, `undefined` when not an encoding tag
 */
function charsetLabelFromMetaAttributes(attrs) {
  if (attrs.has('charset')) {
    return normaliseCharsetLabel(attrs.get('charset') ?? '')
  }
  const httpEquiv = attrs.get('http-equiv')?.trim()
  if (httpEquiv && /^content-type$/i.test(httpEquiv) && attrs.has('content')) {
    return charsetFromContentType(attrs.get('content') ?? '')
  }
  return undefined
}

/**
 * Bounded, document-order prescan of the document head. Skips HTML comments,
 * parses `<meta>` attributes, and accepts only a real `charset` attribute or a
 * `content` MIME value on the same tag as `http-equiv=content-type`. Latin-1
 * preserves byte values 0x80–0xFF so a windows-1252 declaration is readable
 * before the body is decoded.
 *
 * Reads at most the first 8192 bytes (WHATWG-style bounded head scan). A
 * `<meta charset>` declaration beyond that window is not detected; decoding
 * then falls back to UTF-8 with no diagnostic distinguishing "no declaration"
 * from "declaration beyond the prescan window".
 *
 * @param {Buffer} body
 * @returns {string | null}
 */
function charsetFromHtmlMeta(body) {
  const head = body.subarray(0, Math.min(body.length, 8192)).toString('latin1')
  let pos = 0
  while (pos < head.length) {
    if (head.startsWith('<!--', pos)) {
      const commentEnd = head.indexOf('-->', pos + 4)
      pos = commentEnd === -1 ? head.length : commentEnd + 3
      continue
    }

    if (head[pos] !== '<') {
      pos += 1
      continue
    }

    // Locate the end of this markup token while respecting quoted values.
    // This prevents tag-looking text inside an attribute from becoming a
    // separate candidate and allows `>` inside a quoted attribute value.
    let quote = ''
    let tagEnd = pos + 1
    for (; tagEnd < head.length; tagEnd += 1) {
      const ch = head[tagEnd]
      if (quote) {
        if (ch === quote) quote = ''
      } else if (ch === '"' || ch === "'") {
        quote = ch
      } else if (ch === '>') {
        break
      }
    }

    const nameStart = pos + 1
    let nameEnd = nameStart
    while (nameEnd < head.length && /[A-Za-z0-9]/.test(head[nameEnd])) nameEnd += 1
    const tagName = head.slice(nameStart, nameEnd).toLowerCase()
    const afterName = head[nameEnd] ?? ''
    if (tagEnd < head.length && tagName === 'meta' && /[\t\n\f\r />]/.test(afterName)) {
      const attrs = parseMetaAttributes(head.slice(nameEnd, tagEnd))
      const label = charsetLabelFromMetaAttributes(attrs)
      if (label) return label
    }

    // An unterminated tag cannot contain a later valid tag in the prescan.
    pos = tagEnd < head.length ? tagEnd + 1 : head.length
  }
  return null
}

/**
 * Named entities that appear in these publishers' statutory text.
 *
 * Space and dash values are written as escapes rather than literals. A literal
 * U+00A0 is invisible in source: a reviewer cannot see it, a diff cannot show
 * it, and an editor or a paste can silently turn it into an ordinary space —
 * after which this table would decode `&nbsp;` to the wrong character and the
 * ladder's whitespace rung would disagree with the page for a reason nobody
 * could find by reading the file. That is not hypothetical: `&ensp;`, `&emsp;`
 * and `&thinsp;` were each decoding to an ordinary space instead of U+2002,
 * U+2003 and U+2009, and nothing in the source could have shown it. Writing
 * them as escapes is what made them legible enough to be wrong.
 *
 * The dashes follow for the same reason at one remove: U+2212 and U+2013 are
 * not distinguishable from `-` at a glance. Visible glyphs whose key already
 * names them — the curly quotes, the section sign, the fractions — stay
 * literal, because there the character is the clearest thing to read.
 *
 * Null-prototype, because the key comes from a fetched page. A plain object
 * literal inherits from `Object.prototype`, so `&constructor;` decoded to the
 * source text of `Object` and `&toString;` to a function body: a page could
 * inject arbitrary text into its own normalised form and so be matched against
 * a quote it does not contain, or away from one it does. The guard belongs on
 * the table and not at the call site. An `Object.hasOwn` check is one forgotten
 * caller away from coming back, whereas an empty prototype closes the whole
 * class for every present and future reader of this table.
 */
const ENTITIES = Object.freeze(Object.assign(Object.create(null), {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  mdash: '\u2014', ndash: '\u2013', minus: '\u2212', hellip: '…',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  sect: '§', frac12: '½', frac14: '¼', frac34: '¾',
  ensp: '\u2002', emsp: '\u2003', thinsp: '\u2009', shy: '', times: '×',
  middot: '·', bull: '•', deg: '°', reg: '®', trade: '™',
}))

/** Largest codepoint `String.fromCodePoint` accepts; above it, it throws. */
const MAX_CODE_POINT = 0x10ffff

/**
 * A numeric entity naming a codepoint outside Unicode (`&#x110000;`, `&#-1;`)
 * is left as written rather than decoded. `String.fromCodePoint` throws a
 * RangeError on those, and a throw here would take down the whole run on one
 * malformed page — which is the one thing this tool must not do. Its value is
 * that it finishes and produces a ledger, so a page nobody can parse has to
 * degrade to a reported failure for that page and nothing more.
 *
 * @param {string} s
 */
function decodeEntities(s) {
  // Hex and decimal are separate alternatives on purpose. A single
  // `#[xX]?[0-9a-fA-F]+` also matches `&#12AF;`, which the decimal branch then
  // reads with `parseInt(…, 10)` — that stops at the `A` and returns 12, so a
  // malformed entity is silently replaced by a form feed rather than left
  // alone. Requiring an explicit x/X for hex and digits-only for decimal means
  // anything malformed matches nothing and falls through untouched, which is
  // the behaviour every other guard in this file aims for: degrade to leaving
  // the text as it was, never to quietly altering it.
  return s.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, body) => {
    if (body.startsWith('#')) {
      const code =
        body[1] === 'x' || body[1] === 'X'
          ? Number.parseInt(body.slice(2), 16)
          : Number.parseInt(body.slice(1), 10)
      return Number.isInteger(code) && code >= 0 && code <= MAX_CODE_POINT
        ? String.fromCodePoint(code)
        : match
    }
    return ENTITIES[body] ?? match
  })
}

/**
 * Two variants, because neither joiner is right for every publisher.
 *
 *   - joiner ' ' keeps block boundaries apart, which is what govinfo's
 *     `<p>` structure needs.
 *   - joiner '' is the only way LII's inline markup survives: LII wraps every
 *     defined term in an `<a>`, so `contribution</a>.` becomes "contribution ."
 *     under a space joiner and no quote could ever match. govinfo likewise
 *     embeds `<!-- PDFPage:1310 -->` in the middle of "retirement".
 *
 * A quote need only match one variant. Testing both costs nothing and removes
 * an entire class of false "absent passage" reports.
 *
 * @param {string} html
 * @returns {string[]}
 */
export function htmlVariants(html) {
  const withoutNoise = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  return ['', ' '].map((joiner) =>
    collapse(
      decodeEntities(
        withoutNoise.replace(/<!--[\s\S]*?-->/g, joiner).replace(/<[^>]+>/g, joiner),
      ).replace(INVISIBLE, ''),
    ),
  )
}

// ─── Local I/O is never evidence ─────────────────────────────────────────────
/**
 * THE RULE: a local I/O failure must never produce a verdict about a source.
 *
 * The cache and the PDF scratch directory are conveniences. Whether this
 * machine can write to them is a fact about this machine, and every verdict
 * this script emits is a claim about a published document or about the
 * registry. Letting a read-only directory reach a verdict is the same error as
 * blaming a publisher for a missing poppler — an accusation aimed at whoever is
 * standing nearest rather than at whatever actually broke. Worse, the accusation
 * is loud: UNFETCHABLE is SERIOUS and exits non-zero, so one unwritable cache
 * would report every cited source as unreachable while all of them were, in
 * fact, fetched.
 *
 * So local failures degrade and warn. They never return, never throw past the
 * call that caused them, and never change what the ledger says.
 *
 * Warned once per kind per run: a read-only cache directory fails identically
 * on every URL, and ninety copies of one warning would bury the ledger the run
 * exists to print.
 */
const warnedLocalIo = new Set()

/** @param {string} what @param {unknown} err */
function warnLocalIo(what, err) {
  if (warnedLocalIo.has(what)) return
  warnedLocalIo.add(what)
  console.error(`warning: ${what}: ${String(err)}`)
  console.error('         continuing — this affects speed, not verdicts.')
}

let pdfExtractorChecked = false
let pdfExtractorAvailable = false

/**
 * Poppler's pdftotext, if it happens to be installed. It is deliberately not a
 * dependency: PDF sources can only ever be word-level verified anyway (see
 * below), so making the whole script unrunnable without a native binary would
 * trade a large benefit for a small one.
 */
function hasPdfExtractor() {
  if (pdfExtractorChecked) return pdfExtractorAvailable
  pdfExtractorChecked = true
  try {
    execFileSync('pdftotext', ['-v'], { stdio: 'ignore' })
    pdfExtractorAvailable = true
  } catch (err) {
    // `pdftotext -v` exits 99 in the Xpdf-derived builds, so a non-zero status
    // is not absence. A missing binary throws with `status: null` and an
    // ENOENT-shaped `code`; a binary that ran and complained sets `status`.
    pdfExtractorAvailable = typeof err?.status === 'number'
  }
  return pdfExtractorAvailable
}

/**
 * Extract text from a PDF in both reading orders.
 *
 * Extraction is lossy in ways that matter here: § comes out as U+FFFD, ½ is
 * glued to the preceding digit ("701/2"), and every curly character is gone.
 * That is why a PDF source can never produce a PASS — only "word-level
 * verified" or "not verifiable". The de-hyphenated variant undoes line-break
 * hyphenation, which otherwise splits words mid-sentence.
 *
 * @param {Buffer} body
 * @returns {string[]}
 */
function pdfVariants(body) {
  if (!hasPdfExtractor()) return []
  /** @type {string | null} */
  let dir = null
  try {
    // Inside the try: staging the PDF is local I/O, and an unwritable temp
    // directory used to throw straight past `loadSource` and abort the run
    // before it printed a ledger. Returning no variants instead routes the
    // source to PDF-NOT-VERIFIABLE — "the document arrived and the local
    // reader failed" — which is the verdict that names the right culprit.
    dir = mkdtempSync(join(tmpdir(), 'rg-verify-quotes-'))
    const file = join(dir, 'source.pdf')
    writeFileSync(file, body)
    const raw = []
    for (const flags of [[], ['-layout']]) {
      try {
        raw.push(
          execFileSync('pdftotext', ['-q', ...flags, file, '-'], {
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
          }),
        )
      } catch {
        // One reading order failing is survivable; both failing yields [].
      }
    }
    // U+FFFD is what the extractor emits for characters it cannot map — in
    // these documents almost always § or ½. Offering all three readings lets
    // the section-sign and fractions rungs do their job instead of the
    // difference being mistaken for a change of words.
    const readings = ['§', '½', '']
    return raw.flatMap((t) =>
      [t, t.replace(/-\r?\n/g, '')].flatMap((variant) =>
        readings.map((glyph) => collapse(variant.replace(/\ufffd/g, glyph).replace(INVISIBLE, ''))),
      ),
    )
  } catch (err) {
    warnLocalIo('could not stage a PDF for extraction in the temp directory', err)
    return []
  } finally {
    if (dir !== null) {
      try {
        rmSync(dir, { recursive: true, force: true })
      } catch (err) {
        // A scratch directory that will not delete is litter, not a finding.
        warnLocalIo('could not remove a temp directory', err)
      }
    }
  }
}

// ─── Fetch with an on-disk cache ─────────────────────────────────────────────
/** @param {string} url */
const cacheKey = (url) => createHash('sha256').update(url).digest('hex').slice(0, 16)

/**
 * @typedef {object} Source
 * @property {string} url
 * @property {boolean} ok            False means nothing on this page can be checked. Three routes
 *                                   reach it: the fetch failed, the response was a block page, or
 *                                   it came back a stub (assertion 3). A PDF that fetched but
 *                                   would not extract is also `ok: false` — see `pdfUnreadable`,
 *                                   which is what separates the two verdicts.
 * @property {string} [problem]      Why it is unusable, when !ok.
 * @property {boolean} isPdf
 * @property {boolean} [pdfUnreadable] Set alongside `ok: false` when a PDF fetched but no text
 *                                     could be extracted. The distinction is whose fault it is:
 *                                     the document arrived and the local reader failed, so its
 *                                     quotes report PDF-NOT-VERIFIABLE, not UNFETCHABLE. Blaming
 *                                     the publisher for a missing poppler would be a finding
 *                                     about this machine.
 * @property {string[]} variants     Normalised full-text renderings; a quote need match only one.
 * @property {boolean} [suspectStub] The text was shorter than MIN_SOURCE_TEXT_CHARS. Variants are
 *                                   still searched — a match on a tiny page is real (a repealed
 *                                   chapter's page is one line) — but a miss reports UNFETCHABLE
 *                                   with the stub problem instead of ABSENT.
 * @property {boolean} fromCache
 */

/**
 * Cached response metadata, or null when the file cannot be trusted.
 *
 * @param {string} metaPath
 * @returns {{contentType?: string, status?: number, bytes?: number} | null}
 */
function readCacheMeta(metaPath) {
  try {
    const parsed = JSON.parse(readFileSync(metaPath, 'utf8'))
    return typeof parsed === 'object' && parsed !== null ? parsed : null
  } catch {
    return null
  }
}

/**
 * @param {string} url
 * @param {{cacheDir: string, refresh: boolean, delayMs: number, fetchImpl?: typeof fetch}} opts
 * @returns {Promise<{body: Buffer, contentType: string, status: number, finalUrl: string, fromCache: boolean, fetchProfile: 'transparent' | 'browserFallback', error?: string}>}
 */
export async function fetchWithCache(url, opts) {
  const key = cacheKey(url)
  const bodyPath = join(opts.cacheDir, `${key}.body`)
  const metaPath = join(opts.cacheDir, `${key}.meta.json`)
  if (!opts.refresh && existsSync(bodyPath) && existsSync(metaPath)) {
    // A truncated or hand-edited meta file is a cache MISS, not a crash. An
    // interrupted write leaves exactly that, and aborting on it would be the
    // one failure mode this tool exists to avoid — it is worth something only
    // if it finishes and produces a ledger. Falling through refetches.
    const meta = readCacheMeta(metaPath)
    if (meta !== null) {
      // The body is checked against the byte count the meta recorded, because a
      // short body is worse than a missing one: it yields a real-looking
      // verdict. A quote that runs past the truncation point comes back ABSENT,
      // and an ABSENT is an accusation against the registry — so a corrupted
      // cache would report a defect that belongs to the disk. Length mismatch
      // falls through and refetches. So does a meta with no usable byte count —
      // missing, non-numeric, or NaN — because an entry we cannot verify is not
      // evidence, and trusting it unchecked would reintroduce exactly the
      // real-looking wrong verdict the check exists to prevent. The file is left
      // on disk; the refetch overwrites it.
      //
      // The read itself is guarded for the same reason the meta read is: a body
      // file that exists but cannot be read — permissions, a directory where a
      // file should be, a half-written entry on a full disk — is a local fault,
      // and it used to throw straight past `loadSource` and end the run. It is a
      // cache miss like any other.
      let cached = null
      try {
        cached = readFileSync(bodyPath)
      } catch (err) {
        warnLocalIo(`could not read the cached body in ${opts.cacheDir}`, err)
      }
      if (
        cached !== null &&
        typeof meta.bytes === 'number' &&
        Number.isFinite(meta.bytes) &&
        cached.length === meta.bytes &&
        // A cached refusal from before a host joined the allowlist would
        // replay the 403 forever and the ladder would never run; a refused
        // status on an allowlisted host is a cache miss, not evidence.
        !(fallbackEligible(new URL(url).host, meta.status ?? 0) && meta.fetchProfile !== 'browserFallback') &&
        // Browser-fallback rows cached before redirect validation cannot replay.
        !(meta.fetchProfile === 'browserFallback' && meta.fetchPolicyVersion !== FETCH_POLICY_VERSION)
      ) {
        return {
          body: cached,
          contentType: meta.contentType ?? '',
          status: meta.status ?? 0,
          finalUrl: url,
          fromCache: true,
          fetchProfile: meta.fetchProfile === 'browserFallback' ? 'browserFallback' : 'transparent',
        }
      }
    }
  }
  await sleep(opts.delayMs)
  const fetchImpl = opts.fetchImpl ?? fetch
  let fetchProfile = /** @type {'transparent' | 'browserFallback'} */ ('transparent')
  let result = await fetchOnce(url, USER_AGENT, { redirect: 'follow', fetchImpl })
  if (
    result.error === undefined &&
    fallbackEligible(new URL(url).host, result.status) &&
    sameApprovedFetchHost(url, result.finalUrl).ok
  ) {
    // The transparent identity was explicitly refused by an allowlisted host on
    // that same host — never after a redirect to a different one. One disclosed
    // retry as a browser with redirects refused at the fetch layer so the
    // fallback identity cannot be forwarded to another host.
    await sleep(opts.delayMs)
    const retried = await fetchOnce(url, BROWSER_FALLBACK_UA, { redirect: 'error', fetchImpl })
    if (
      retried.error === undefined &&
      retried.status >= 200 && retried.status < 300 &&
      !BLOCK_MARKERS.test(retried.body.toString('utf8'))
    ) {
      result = retried
      fetchProfile = 'browserFallback'
    }
  }
  if (result.error === undefined) {
    // Persisting is best-effort, and it has its own catch on purpose. Under the
    // outer one, a read-only or full cache directory returned an empty body and
    // an error — so a source that arrived intact became UNFETCHABLE, and a run
    // on such a machine would report every cited document unreachable while
    // every one of them had been fetched.
    try {
      mkdirSync(opts.cacheDir, { recursive: true })
      writeFileSync(bodyPath, result.body)
      writeFileSync(
        metaPath,
        `${JSON.stringify(
          {
            url,
            status: result.status,
            contentType: result.contentType,
            fetchedAt: new Date().toISOString(),
            bytes: result.body.length,
            fetchProfile,
            ...(fetchProfile === 'browserFallback' ? { fetchPolicyVersion: FETCH_POLICY_VERSION } : {}),
          },
          null,
          1,
        )}\n`,
      )
    } catch (err) {
      warnLocalIo(`could not write the source cache in ${opts.cacheDir}`, err)
    }
  }
  return { ...result, fetchProfile }
}

/**
 * One fetch attempt under one client identity. Streaming, capped, no caching —
 * the caller owns persistence and the identity ladder.
 *
 * Transparent attempts follow redirects and preserve the final response URL.
 * Browser-fallback attempts refuse redirects at the fetch layer.
 *
 * @param {string} url
 * @param {string} userAgent
 * @param {{ redirect?: RequestRedirect, fetchImpl?: typeof fetch }} [opts]
 * @returns {Promise<{body: Buffer, contentType: string, status: number, finalUrl: string, fromCache: false, error?: string}>}
 */
async function fetchOnce(url, userAgent, opts = {}) {
  const redirect = opts.redirect ?? 'follow'
  const fetchImpl = opts.fetchImpl ?? fetch
  try {
    const response = await fetchImpl(url, {
      redirect,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        'user-agent': userAgent,
        accept: 'text/html,application/xhtml+xml,application/pdf,*/*',
        'accept-language': 'en-US,en;q=0.9',
      },
    })
    const finalUrl = response.url
    // Bounded read, enforced while reading rather than after. An earlier
    // version checked `content-length` and then called `arrayBuffer()`, which
    // is not a bound at all: a server that omits the header, understates it, or
    // redirects to something enormous still gets fully buffered, and the
    // process dies before printing a ledger — the one failure this tool must
    // not have. Streaming and stopping at the cap makes the limit real
    // regardless of what the server claims.
    const contentType = response.headers.get('content-type') ?? ''
    const overCap = {
      body: Buffer.alloc(0),
      contentType,
      status: response.status,
      finalUrl,
      fromCache: false,
    }
    if (response.body === null) {
      return { ...overCap, error: 'response carried no body' }
    }
    /** @type {Buffer[]} */
    const chunks = []
    let received = 0
    for await (const chunk of response.body) {
      const buf = Buffer.from(chunk)
      received += buf.byteLength
      if (received > MAX_SOURCE_BYTES) {
        // Abandon the rest of the transfer rather than draining it.
        await response.body.cancel()
        return { ...overCap, error: `source exceeds the ${MAX_SOURCE_BYTES}-byte cap` }
      }
      chunks.push(buf)
    }
    const body = Buffer.concat(chunks)
    return { body, contentType, status: response.status, finalUrl, fromCache: false }
  } catch (err) {
    return {
      body: Buffer.alloc(0),
      contentType: '',
      status: 0,
      finalUrl: url,
      fromCache: false,
      error: String(err),
    }
  }
}

/**
 * @param {string} url
 * @param {{cacheDir: string, refresh: boolean, delayMs: number}} opts
 * @returns {Promise<Source>}
 */
async function loadSource(url, opts) {
  const { body, contentType, status, fromCache, fetchProfile, error } = await fetchWithCache(url, opts)
  const base = { url, isPdf: false, variants: [], fromCache, fetchProfile }
  if (error) return { ...base, ok: false, problem: `request failed: ${error}` }
  if (status < 200 || status >= 300) return { ...base, ok: false, problem: `HTTP ${status}` }

  const isPdf = contentType.includes('pdf') || body.subarray(0, 4).toString('latin1') === '%PDF'
  if (isPdf) {
    const variants = pdfVariants(body)
    if (variants.length === 0) {
      // The document was fetched; it just cannot be read here. That is a local
      // tooling gap, not a registry defect, so it must not fail the run the way
      // an unreachable source does.
      return {
        ...base,
        isPdf: true,
        ok: false,
        pdfUnreadable: true,
        problem: hasPdfExtractor()
          ? // Two causes reach here and this cannot tell them apart: a document
            // with no extractable text, and a local staging failure. Naming only
            // the first would blame the publisher for this machine — so it names
            // both, and the local one prints a warning of its own.
            'no text could be extracted — a scanned or protected PDF, or a local extraction failure'
          : 'no PDF text extractor on PATH — install poppler-utils to check PDF-sourced quotes',
      }
    }
    return { ...base, isPdf: true, ok: true, variants }
  }

  const text = decodeHtmlBody(body, contentType)
  if (BLOCK_MARKERS.test(text)) {
    return { ...base, ok: false, problem: 'bot challenge or block page returned instead of the document' }
  }
  const variants = htmlVariants(text)
  // Measured on the LONGEST variant, not the first. `htmlVariants` returns two
  // deliberately different joiner strategies, and the one that does not insert
  // spacing between tags is routinely shorter — so testing `variants[0]` alone
  // can condemn a real page as a stub while the other variant holds the whole
  // document. A false UNFETCHABLE is the costlier error here: it hides a usable
  // source behind a verdict that reads like the publisher's fault.
  const longestVariant = variants.reduce((left, right) => (right.length > left.length ? right : left))
  if (longestVariant.length < MIN_SOURCE_TEXT_CHARS) {
    // Not condemned outright: some documents genuinely ARE this short — a
    // repealed chapter's page is one line of repeal history. The variants are
    // kept and verdictFor decides per quote: a quote that MATCHES a tiny page
    // cannot be a false absence, while a quote that misses reports
    // UNFETCHABLE with this problem rather than ABSENT, so a shell page
    // still never accuses the registry.
    return {
      ...base,
      ok: true,
      suspectStub: true,
      variants,
      problem: `only ${longestVariant.length} characters of text — a shell or error page, not the document`,
    }
  }
  return { ...base, ok: true, variants }
}

// ─── Matching ────────────────────────────────────────────────────────────────
/**
 * First ladder rung at which `needle` is a substring of any source variant.
 * @param {readonly string[]} variants
 * @param {string} needle
 * @returns {number} rung index, or -1 if it never matches
 */
function matchRung(variants, needle, isPdf = false) {
  for (let depth = 0; depth < LADDER.length; depth += 1) {
    const target = ladderTo(needle, depth, isPdf)
    if (variants.some((v) => ladderTo(v, depth, isPdf).includes(target))) return depth
  }
  return -1
}

/** @param {readonly string[]} variants @param {string} needle */
const matchesStray = (variants, needle) => {
  const target = collapse(strayPunctuation(ladderTo(needle, LADDER_FLOOR)))
  return variants.some((v) => collapse(strayPunctuation(ladderTo(v, LADDER_FLOOR))).includes(target))
}

/** @param {readonly string[]} variants @param {string} needle */
const matchesWords = (variants, needle) => {
  const target = wordsOnly(needle)
  return variants.some((v) => wordsOnly(v).includes(target))
}

/** Split a quote on deliberate elision markers. */
function segmentsOf(quote) {
  return /\.\.\.|…/.test(quote)
    ? quote.split(/\s*(?:\.\.\.|…)\s*/).map((s) => s.trim()).filter(Boolean)
    : [quote]
}

/**
 * Longest word-prefix of the quote present in the source, plus what the source
 * says at the point the quote leaves it. This is diagnosis, not assertion: it
 * is what tells a reader whether a failure is a composed sentence, a dropped
 * clause, or a `$` spelled out as the word "dollars".
 *
 * Pass the same form of the quote the verdict was decided on. TRUNCATED decides
 * on the segment with its terminal mark removed, so it must probe with that:
 * probing the raw segment walks back into the mark the verdict just ruled out,
 * stops the prefix one word early, and opens the snippet by repeating the
 * quote's own last word — describing the punctuation the detail line has
 * already named instead of the continuation nobody can see yet.
 *
 * Known limitation: `continuation` is sliced out of the *normalised* source, so
 * the snippet is lowercased and carries whatever else `norm` folded. It is a
 * pointer to the place in the document, not a quotation from it. Slicing the
 * raw text instead would mean mapping an offset back through the ladder, which
 * changes lengths at nearly every rung.
 *
 * @param {readonly string[]} variants
 * @param {string} needle
 * @param {(s: string) => string} [norm] Word-preserving normaliser; PDFs pass wordsOnly.
 */
function divergence(variants, needle, norm = (s) => ladderTo(s, DIAGNOSIS_RUNG)) {
  // Whatever normaliser is used must leave words separated, so a prefix can be
  // counted: the ladder one stops one rung short of whitespace removal.
  const normalised = variants.map(norm)
  const words = norm(needle).split(' ')
  const present = (count) => {
    const prefix = words.slice(0, count).join(' ')
    return normalised.some((v) => v.includes(prefix))
  }
  let low = 0
  let high = words.length
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (present(mid)) low = mid
    else high = mid - 1
  }
  const prefix = words.slice(0, low).join(' ')
  let continuation = ''
  if (low > 0) {
    for (const v of normalised) {
      const at = v.indexOf(prefix)
      if (at >= 0) {
        continuation = v.slice(at + prefix.length, at + prefix.length + 180).trim()
        break
      }
    }
  }
  return { matchedWords: low, totalWords: words.length, continuation }
}

// ─── Verdicts ────────────────────────────────────────────────────────────────
/**
 * Verdicts that mean the registry is wrong, or cannot be shown to be right.
 *
 * Exported because the published rule-coverage ledger classifies the same
 * verdicts in `src/rules/coverageReport.ts`; `src/rules/quoteVerdicts.test.ts`
 * asserts the two sets are equal, so a failing verdict added here without a
 * matching ledger edit fails the suite instead of silently under-reporting
 * broken citations on the transparency page.
 */
export const SERIOUS = Object.freeze(['ABSENT', 'TRUNCATED', 'ELISION-BROKEN', 'UNFETCHABLE'])
/** Verdicts that mean the quote is faithful but not literally character-exact. */
const ADVISORY = Object.freeze(['PUNCTUATION', 'ELISION-PUNCTUATION'])

/**
 * @param {{id: string, citation: string, url: string, host: string, quotedText: string}} entry
 * @param {Source} source
 */
export function verdictFor(entry, source) {
  const decided = verdictForInner(entry, source)
  // Disclosure, not disqualification: a verified quote on a page the length
  // heuristic flagged stays verified, and the ledger says where it matched.
  if (source.suspectStub && decided.verdict !== 'UNFETCHABLE') {
    return { ...decided, detail: decided.detail + ' (matched on a page below the shell-length threshold)' }
  }
  return decided
}

function verdictForInner(entry, source) {
  if (source.pdfUnreadable) {
    return { verdict: 'PDF-NOT-VERIFIABLE', detail: source.problem ?? 'PDF text could not be extracted' }
  }
  if (!source.ok) {
    return { verdict: 'UNFETCHABLE', detail: source.problem ?? 'source unavailable' }
  }

  const quote = collapse(entry.quotedText.replace(INVISIBLE, ''))
  const elided = /\.\.\.|…/.test(quote)
  const segments = segmentsOf(quote)

  if (elided && segments.length === 0) {
    return { verdict: 'ELISION-BROKEN', detail: 'no substantive segment between elision markers' }
  }

  // A PDF can never produce a PASS. Extraction loses § (U+FFFD), glues ½ to the
  // preceding digit, and drops every curly character, so certifying that a
  // quote is *character*-exact against extracted text would be an assertion
  // about poppler, not about the registry. The strongest honest claim is that
  // the words are all there. Words that are genuinely *absent* remain a real
  // finding — extraction loss cannot add or remove whole words.
  if (source.isPdf) {
    const missing = segments.filter((s) => matchRung(source.variants, s, source.isPdf) < 0)
    if (missing.length === 0) {
      return {
        verdict: 'PDF-WORD-LEVEL',
        detail: elided
          ? segments.length === 1
            ? '1 elision segment, all present in the extracted text'
            : `${segments.length} elision segments, all present in the extracted text`
          : 'present in the extracted text; character fidelity is not verifiable from a PDF',
      }
    }
    const trimmed = missing.map((s) => s.replace(/[.;:,]+$/, ''))
    if (
      trimmed.some((s, i) => s !== missing[i]) &&
      trimmed.every((s) => matchesWords(source.variants, s))
    ) {
      return {
        verdict: 'TRUNCATED',
        detail: `the quote ends with a terminal ${terminalCut(missing)} the source does not have there`,
        // `trimmed[0]` for the same reason as the HTML branch below, though
        // here it changes nothing today: `wordsOnly` deletes every non-alphanumeric
        // character, so it strips the terminal mark whether or not the segment
        // arrived trimmed. Aligned anyway, because the next person to read these
        // two branches should not have to work out why they differ, and because
        // the equivalence is a property of the normaliser rather than of this
        // verdict — it would stop holding the moment either changes.
        diagnosis: divergence(source.variants, trimmed[0], wordsOnly),
      }
    }
    if (missing.every((s) => matchesWords(source.variants, s))) {
      // Every word is present but no rendering fold explains the remaining
      // difference. On an HTML source that would be a finding; here it is
      // indistinguishable from extraction damage, so it stays undetermined.
      return {
        verdict: 'PDF-NOT-VERIFIABLE',
        detail: 'words all present, but the character difference cannot be separated from extraction loss',
      }
    }
    return {
      verdict: elided ? 'ELISION-BROKEN' : 'ABSENT',
      detail: 'the words do not appear in the document (word-level, so extraction loss does not explain it)',
      diagnosis: divergence(source.variants, missing[0], wordsOnly),
    }
  }

  const rungs = segments.map((s) => matchRung(source.variants, s, source.isPdf))

  if (rungs.every((r) => r === 0)) {
    return elided
      ? {
          verdict: 'ELISION-EXACT',
          detail:
            segments.length === 1
              ? '1 elision segment, a literal substring'
              : `${segments.length} elision segments, every one a literal substring`,
        }
      : { verdict: 'EXACT', detail: 'literal substring of the source' }
  }

  if (rungs.every((r) => r >= 0)) {
    const used = [...new Set(rungs.filter((r) => r > 0).map((r) => LADDER[r].name))]
    return {
      verdict: elided ? 'ELISION-PUNCTUATION' : 'PUNCTUATION',
      detail: `matches only after: ${used.join(', ')}`,
    }
  }

  const missing = segments.filter((_, i) => rungs[i] < 0)

  // Unmarked truncation: the quote closes a sentence the source keeps writing.
  const trimmed = missing.map((s) => s.replace(/[.;:,]+$/, ''))
  if (
    trimmed.some((s, i) => s !== missing[i]) &&
    trimmed.every((s) => matchRung(source.variants, s, source.isPdf) >= 0)
  ) {
    return {
      verdict: 'TRUNCATED',
      detail: `the quote ends with a terminal ${terminalCut(missing)} the source does not have there`,
      // Probed with `trimmed[0]` — the exact value the verdict was decided on,
      // not a fresh trim that could drift from it. Probing `missing[0]` walked
      // into the terminal mark this verdict has just finished ruling out: the
      // prefix walk stopped one word early and the snippet opened by repeating
      // the quote's own last word, so it showed where the punctuation differs.
      // The reader already knows that — the detail line says it. What TRUNCATED
      // is for is showing where the source keeps writing, and that only appears
      // once the mark is out of the way.
      diagnosis: divergence(source.variants, trimmed[0]),
    }
  }

  if (missing.every((s) => matchesStray(source.variants, s))) {
    return {
      verdict: elided ? 'ELISION-PUNCTUATION' : 'PUNCTUATION',
      // Symmetric: `matchesStray` strips the mark from the quote and from the
      // source, so a match here proves only that the two disagree about one —
      // not that the source lacks it. Naming a direction the test cannot see
      // would be the same overconfidence this script exists to catch.
      detail:
        'matches only after ignoring a comma, period, semicolon or colon on which the quote and the source disagree',
    }
  }

  // A miss against a suspect stub is not evidence of absence: the page text
  // was too short to be trusted as the document (a shell, a challenge page,
  // an error body). This sits AFTER the truncation and stray-punctuation
  // rungs on purpose — a short page with a fixable quote defect still gets
  // its diagnostic verdict — and only the final absence claim is replaced,
  // so a shell page never turns into an accusation against the registry.
  if (source.suspectStub) {
    return { verdict: 'UNFETCHABLE', detail: source.problem ?? 'source text too short to trust' }
  }

  return {
    verdict: elided ? 'ELISION-BROKEN' : 'ABSENT',
    detail: elided
      ? `${missing.length} of ${segments.length} elision segments do not appear on the page`
      : 'the passage does not appear on the page',
    diagnosis: divergence(source.variants, missing[0]),
  }
}

/**
 * Apostrophe style against the host's measured convention. Independent of the
 * verdict — a quote can be an exact substring of a *different* host's page and
 * still carry the wrong apostrophe for the page it cites.
 *
 * @param {string} host
 * @param {string} quotedText
 */
function apostropheMismatch(host, quotedText) {
  const convention = HOST_CONVENTIONS[host]
  if (!convention || convention.apostrophe === null) return null
  const wants = convention.apostrophe
  const has = wants === "'" ? /’/ : /'/
  if (!has.test(quotedText)) return null
  return wants === "'"
    ? 'quote uses U+2019 (’) where this host renders U+0027 (\')'
    : "quote uses U+0027 (') where this host renders U+2019 (’)"
}

// ─── Registry extraction ─────────────────────────────────────────────────────
/**
 * Read the registry straight from source. Node 24 strips TypeScript types
 * natively, and the engine's tsconfig sets `erasableSyntaxOnly`, which
 * guarantees the file contains nothing that stripping cannot handle — so this
 * needs no prior `pnpm run build`, unlike generate-schema.mjs.
 */
async function loadRegistry() {
  const registryPath = join(pkgDir, 'src', 'rules', 'taxRuleRegistry.ts')
  const { TAX_RULE_REGISTRY } = await import(pathToFileURL(registryPath).href)
  /** @type {{id: string, citation: string, kind: string, url: string, host: string, quotedText: string}[]} */
  const entries = []
  for (const [id, rule] of Object.entries(TAX_RULE_REGISTRY)) {
    for (const authority of rule.authority) {
      entries.push({
        id,
        citation: authority.citation,
        kind: authority.kind,
        url: authority.url,
        host: new URL(authority.url).host,
        quotedText: authority.quotedText,
      })
    }
  }
  return { recordCount: Object.keys(TAX_RULE_REGISTRY).length, entries }
}

// ─── Reporting ───────────────────────────────────────────────────────────────
const truncate = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1)}…`)

/** @param {{verdict: string}[]} results */
function tally(results) {
  /** @type {Record<string, number>} */
  const counts = {}
  for (const r of results) counts[r.verdict] = (counts[r.verdict] ?? 0) + 1
  return counts
}

function printLedger(results, apostrophes, meta) {
  const counts = tally(results)
  const seriousRows = results.filter((r) => SERIOUS.includes(r.verdict))
  const advisoryRows = results.filter((r) => ADVISORY.includes(r.verdict))

  const line = (n = 78) => console.log('─'.repeat(n))

  console.log('')
  line()
  console.log('QUOTE FIDELITY LEDGER — packages/engine/src/rules/taxRuleRegistry.ts')
  line()
  console.log(
    `${meta.recordCount} records · ${results.length} authority entries · ${meta.urlCount} distinct URLs ` +
      `(${meta.fetched} fetched, ${meta.cached} from cache)`,
  )
  console.log('')

  console.log(`SERIOUS — the registry is wrong here, or cannot be shown to be right   [${seriousRows.length}]`)
  for (const verdict of SERIOUS) {
    const rows = seriousRows.filter((r) => r.verdict === verdict)
    if (rows.length === 0) continue
    console.log('')
    console.log(`  ${verdict}  (${rows.length})`)
    for (const row of rows) {
      console.log(`    ${row.id}`)
      console.log(`      ${row.citation}  ·  ${row.host}`)
      console.log(`      ${row.detail}`)
      if (row.diagnosis) {
        const { matchedWords, totalWords, continuation } = row.diagnosis
        console.log(`      quote:  ${truncate(collapse(row.quotedText), 150)}`)
        console.log(`      ${matchedWords}/${totalWords} words of the quote match, then the source reads:`)
        console.log(`      source: …${truncate(continuation, 150)}`)
      }
    }
  }
  if (seriousRows.length === 0) console.log('  none.')

  console.log('')
  line()
  console.log(`ADVISORY — faithful, but not literally character-exact   [${advisoryRows.length}]`)
  /** @type {Record<string, string[]>} */
  const byDetail = {}
  for (const row of advisoryRows) (byDetail[row.detail] ??= []).push(row.id)
  for (const [detail, ids] of Object.entries(byDetail).sort((a, b) => b[1].length - a[1].length)) {
    console.log(`  ${String(ids.length).padStart(3)}  ${detail}`)
    console.log(`       ${truncate([...new Set(ids)].join(', '), 140)}`)
  }
  if (advisoryRows.length === 0) console.log('  none.')

  console.log('')
  console.log(`  apostrophe style disagrees with the cited host's convention   [${apostrophes.length}]`)
  for (const row of apostrophes) {
    console.log(`    ${row.id}  ·  ${row.host}  ·  ${row.note}`)
  }

  console.log('')
  line()
  console.log('SUMMARY')
  for (const [verdict, count] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
    const bucket = SERIOUS.includes(verdict)
      ? 'serious'
      : ADVISORY.includes(verdict)
        ? 'advisory'
        : verdict.endsWith('NOT-VERIFIABLE')
          ? 'undetermined'
          : 'ok'
    console.log(`  ${String(count).padStart(4)}  ${verdict.padEnd(20)} ${bucket}`)
  }
  line()
  console.log('')
  console.log('How to read this: DOCS/operations/quote-fidelity.md')
  console.log('This script is NOT a CI gate. A mirror that predates an amendment can fail a')
  console.log('correct quote — confirm against the enrolled text before changing anything.')
  console.log('')
}

// ─── Entry point ─────────────────────────────────────────────────────────────
const HELP = `
verify-quotes — check every quotedText in the tax rule registry against its cited source.

Usage: node packages/engine/scripts/verify-quotes.mjs [options] [filter]

  --filter <substring>   Only entries whose rule id, citation or URL contains this.
                         May also be given as a bare argument.
  --refresh              Ignore the cache and refetch every source.
  --cache-dir <path>     Where to keep fetched sources.
                         Default: packages/engine/node_modules/.cache/verify-quotes
  --delay <ms>           Pause between network requests (default ${DEFAULT_DELAY_MS}).
  --json                 Emit the ledger as JSON instead of text.
  --help                 This message.

Exits non-zero when any entry is ABSENT, TRUNCATED, ELISION-BROKEN or UNFETCHABLE.
Not a CI gate — see the header comment for why.
`

async function main() {
  // Positionals are allowed because `pnpm verify:quotes --filter x` (or the
  // npm-style `-- --filter x`) may forward only the bare value; a lone
  // positional is then treated as the filter rather than crashing the run.
  const args = process.argv.slice(2)
  while (args[0] === '--') args.shift()
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      filter: { type: 'string' },
      refresh: { type: 'boolean', default: false },
      'cache-dir': { type: 'string' },
      delay: { type: 'string' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  })
  if (values.help) {
    console.log(HELP)
    return 0
  }

  const opts = {
    cacheDir: values['cache-dir']
      ? resolve(values['cache-dir'])
      : join(pkgDir, 'node_modules', '.cache', 'verify-quotes'),
    refresh: values.refresh === true,
    // `Number`, not `Number.parseInt`: parseInt stops at the first character it
    // cannot read, so `--delay 1200ms` was accepted as 1200 and `--delay 3s` as
    // 3. Silently honouring a value the user did not ask for is worse than
    // refusing it, and the `Number.isFinite` check below only has teeth if the
    // parse produces NaN for input that is not wholly a number.
    delayMs: values.delay ? Number(values.delay) : DEFAULT_DELAY_MS,
  }
  if (!Number.isFinite(opts.delayMs) || opts.delayMs < 0) {
    throw new RangeError('--delay must be a non-negative number of milliseconds')
  }

  const { recordCount, entries: allEntries } = await loadRegistry()
  const needle = (values.filter ?? positionals[0])?.toLowerCase()
  const entries = needle
    ? allEntries.filter(
        (e) =>
          e.id.toLowerCase().includes(needle) ||
          e.citation.toLowerCase().includes(needle) ||
          e.url.toLowerCase().includes(needle),
      )
    : allEntries

  const urls = [...new Set(entries.map((e) => e.url))]
  if (!values.json) {
    console.error(
      `Fetching ${urls.length} distinct sources for ${entries.length} authority entries ` +
        `(${opts.delayMs}ms apart; cache: ${opts.cacheDir})`,
    )
  }
  if (!hasPdfExtractor() && !values.json) {
    console.error('Note: pdftotext not found on PATH — PDF-sourced quotes will report NOT-VERIFIABLE.')
  }

  /** @type {Map<string, Source>} */
  const sources = new Map()
  let fetched = 0
  let cached = 0
  for (const [index, url] of urls.entries()) {
    const source = await loadSource(url, opts)
    sources.set(url, source)
    if (source.fromCache) cached += 1
    else fetched += 1
    // Redraw in place on a terminal; stay silent when piped to a file, where
    // carriage returns would leave one line of noise per source.
    if (!values.json && process.stderr.isTTY) {
      const mark = source.ok ? '·' : '!'
      process.stderr.write(`\r  ${mark} ${index + 1}/${urls.length}   `)
    }
  }
  if (!values.json && process.stderr.isTTY) process.stderr.write(`\r${' '.repeat(30)}\r`)

  const results = entries.map((entry) => ({
    ...entry,
    ...(sources.get(entry.url)?.fetchProfile === 'browserFallback'
      ? { fetchProfile: /** @type {const} */ ('browserFallback') }
      : {}),
    ...verdictFor(entry, sources.get(entry.url)),
  }))

  const apostrophes = entries
    .map((entry) => ({ ...entry, note: apostropheMismatch(entry.host, entry.quotedText) }))
    .filter((row) => row.note !== null)

  const meta = { recordCount, urlCount: urls.length, fetched, cached }

  if (values.json) {
    console.log(
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          ...meta,
          entryCount: results.length,
          counts: tally(results),
          hostConventions: HOST_CONVENTIONS,
          results: results.map((r) => ({
            id: r.id,
            citation: r.citation,
            host: r.host,
            url: r.url,
            // Binds each verdict to the exact quote it judged: a quotedText
            // edit behind an unchanged citation/URL makes the committed ledger
            // detectably stale instead of silently republishing old verdicts.
            quoteSha256: createHash('sha256').update(r.quotedText, 'utf8').digest('hex').slice(0, 16),
            verdict: r.verdict,
            detail: r.detail,
            diagnosis: r.diagnosis ?? null,
            // Present only when the transparent identity was refused and the
            // disclosed browser retry served the document (see
            // BROWSER_FALLBACK_UA). Absent means the transparent fetch worked.
            ...(r.fetchProfile === 'browserFallback' ? { fetchProfile: r.fetchProfile } : {}),
          })),
          apostropheStyle: apostrophes.map((r) => ({ id: r.id, citation: r.citation, host: r.host, note: r.note })),
        },
        null,
        2,
      ),
    )
  } else {
    printLedger(results, apostrophes, meta)
  }

  return results.some((r) => SERIOUS.includes(r.verdict)) ? 1 : 0
}

if (import.meta.main) {
  process.exitCode = await main()
}
