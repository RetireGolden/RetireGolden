## Claim

Kind: composition. `socialSecurity/piaFromEarnings.ts#zeroYearReplacementGain` re-runs `computePiaFromEarnings` on the same input with one base year's earnings replaced by a sample amount, the window, projection and indexing year unchanged, and publishes the replaced year, the amount, the PIA before and after (each floored to the dime, as the PIA is) and their difference. The replaced year is the latest base year whose earnings, reported or projected, are $0; there is no gain to show when no averaged year is $0 or the amount is not positive. `#zeroYearSampleEarnings` gives the sample the explainer uses: the projection's assumed earnings for its first projected year, or else the latest reported year's amount. Given the projection's first year, it also gives the gain in that year's dollars (`startYearGainMonthly`): each PIA raised by the cost-of-living increases from the eligibility year through the year before the start, as the resolved PIA the step shows is (`pia-cost-of-living-since-eligibility`), and the difference rounded to the dime. The Social Security step prints that gain: "Replacing your $0 year in YEAR with about $X of earnings would add $Y/mo." for a year from the start year on, and, for a year already past, "Had you earned about $X in YEAR, one of your $0 years, your benefit would be $Y/mo higher in START dollars."

Restated 2026-09-27 (the slice's independent review, F7): for a worker 62 or older every base year has passed, so the latest $0 year is a past one, and the gain was printed in eligibility-year dollars beside a PIA shown in the start year's; case O is the review's.

New 2026-09-27 (B2-P1 slice 4, owner decision R9: "recompute through the engine's benefit formula"). Until then planner-ui's `socialSecurity/explain.ts#replaceZeroYearGain` took the raw sample, uncapped and unindexed, over 12 × the computation years, at the bend rate of the current AIME, "a rough estimate at the current bend rate".

## Justification

42 U.S.C. 415(a)(1)(A): the PIA is 90, 32 and 15 percent of the AIME across the bend points, "rounded, if not a multiple of $0.10, to the next lower multiple of $0.10"; 415(b)(1)-(3): the AIME divides the indexed earnings of the benefit computation years by their months, each year's earnings first limited by the contribution and benefit base and indexed by the average wage index of the second year before eligibility, "the national average wage index ... for the computation base year" in the denominator, later years entering unindexed. `computePiaFromEarnings` implements these with its registered limits (`aime-covered-earnings-cap`, `pia-from-aime-bend-points`), so re-running it is the exact gain. The latest $0 year is replaced because an earlier one would be wage-indexed, describing earnings the worker cannot now go back and earn.

## Inputs

A worker born 1966-07-20: eligibility year 2028, base years 1988-2027, indexing year 2026 (a stand-in: the latest published average wage index, 72,800.33 for 2025), bend points for 2028 (a stand-in: 2027's 1,340 and 8,077).

| Case | History | Sample |
|---|---|---:|
| A | $60,000 each year 1995-2024 | 60,000 |
| B | as A | 300,000 |
| C | $300,000 each year 1995-2024 | 300,000 |
| N | $60,000 each year 1988-2024 | 60,000 |

Case O: a worker born 1958-06-15 (68 in 2026) with $50,000 each year 1985-2015, the sample 50,000 (the latest reported year), the projection starting in 2026: eligibility year 2020, base years 1980-2019, indexing year 2018.

## Arithmetic

**A.** SSA 91 FR 67380 publishes the 2025 AWI 72,800.33 and 2027
bend points 1,340/8,077, which now stand in for 2028. Floor each indexed annual
amount to a dollar: the 30 positive years 1995–2024 sum $3,277,637. The other
five averaged years are zero, so AIME=floor(3,277,637/420)=7,803.
PIA=floorDime(.9×1,340+.32×(7,803−1,340))=$3,274.10.
The latest zero year 2027 follows the indexing year, so its $60,000 sample is
unindexed: AIME'=floor(3,337,637/420)=7,946 and PIA'=$3,319.90.
Gain $45.80; the dime floors account for the small difference from the raw marginal estimate.

**B.** The 2027 sample is capped at 192,300 (SSA 91 FR 67380), giving
AIME'=floor((3,277,637+192,300)/420)=8,261, crossing 8,077.
PIA'=floorDime(.9×1,340+.32×6,737+.15×184)=$3,389.40.
Gain $115.30, discriminating the uncapped raw estimate $228.57.

**C.** Cap each historical $300,000 row by its own SSA base before AWI indexing:
the 30 indexed years sum $5,363,864, giving AIME 12,771 and PIA $4,065.90.
Add 192,300 in 2027: AIME'=13,228, PIA'=$4,134.40; gain $68.50.

**N.** No averaged year is $0 (the three $0 base years are dropped): no gain.

In A, B and C the eligibility year, 2028, is after the start year, so no increase applies and the gain in 2026 dollars is the gain.

**O.** The base years 1980-2019 hold 31 years of $50,000 and nine of $0; the latest $0 year is 2019, already past in 2026. Replacing it gives a PIA of 2,538.20 for 2020 against 2,520.30: 17.90. The increases of 2020 to 2025 (1.3, 5.9, 8.7, 3.2, 2.5 and 2.8 percent, each floored to the dime) raise 2,520.30 to 3,195.60, the PIA the step shows, and 2,538.20 to 3,218.10: 22.50 in 2026 dollars (17.90 × 3,195.60/2,520.30 = 22.70 would scale the gain rather than floor each PIA).

## Expected

| Case | Replaced year | piaBefore | piaAfter | gainMonthly | startYearGainMonthly (2026) |
|---|---:|---:|---:|---:|---:|
| A | 2027 | 3,274.1 | 3,319.9 | 45.8 | 45.8 |
| B | 2027 | 3,274.1 | 3,389.4 | 115.3 | 115.3 |
| C | 2027 | 4,065.9 | 4,134.4 | 68.5 | 68.5 |
| O | 2019 | 2,520.3 | 2,538.2 | 17.9 | 22.5 |

Tolerance: exact to the dime (1e−9 absolute). Case N has no gain, and neither does a sample of 0.

## Wrong readings

- The raw sample at the current tier (the retired estimate): B 228.57, C 107.14.
- Capping but not flooring: B 0.32 × 262 + 0.15 × 177.29 = 110.43 (the historical 2026-table wrong reading). With the published 2027 table and integer AIMEs, omitting the PIA dime floors gives 3,389.44 − 3,274.16 = 115.28 instead of the accepted 115.30.
- Indexing a year after the indexing year: none is indexed (415(b)(3)(B)).
- Replacing the earliest $0 year (1988): the sample would be capped at 1988's base of $45,000 and indexed by 72,800.33/19,334.04 to $169,441.
- The eligibility-year gain beside a start-year PIA (the slice's figure before the review): O 17.90 against 22.50.

## Family

outputs: `social-security-zero-year-replacement-gain`.

## Provenance

Derived by: claude (opus 5.5), 2026-09-27, B2-P1 slice 4 derivation, worksheet `social-security-zero-year-replacement-gain.md` (by hand from the AIME and bend points; engine cross-check afterwards); independently checked (C8: 45.70, 110.40 and 66.00; its open question 6 kept the latest $0 year, named in the copy). Case N is new here, and case O is the slice review's (F7), by hand above and by the review's independent model (`ssmodel.py`, which imports nothing from the engine). Implemented by: claude (opus 5.5), 2026-09-27. Reviewed by: not yet reviewed at the time; see the review below.

Reviewed by: Codex (GPT-6-Sol), 2026-09-29, `DOCS/calculations/reviews/REVIEW-2026-09-29-codex-1-social-security.md`.

2027 annual update source: SSA 91 FR 67380,
https://www.govinfo.gov/content/pkg/FR-2026-10-26/pdf/2026-21796.pdf.
The sums and dime results above were independently recomputed using exact
decimal arithmetic on SSA annual wage-index and contribution-base rows;
no engine calculation output supplied the expectations. Case O remains in
historical 2026 dollars and is unchanged.
