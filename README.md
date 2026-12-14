# DaoProposalGuard — GenLayer Intelligent Contract

**A pre-vote risk check for DAO proposals, decided by validator consensus.**

DAOs routinely vote on natural-language proposals that move treasury funds, grant upgrade authority or change governance rules. Deterministic contracts cannot judge whether a proposal is vague, captured or dangerous — but GenLayer validators can.

DaoProposalGuard registers a proposal, computes deterministic risk flags in-contract, then reaches consensus on an LLM risk assessment: band (`LOW`/`MEDIUM`/`HIGH`/`CRITICAL`), score, closed-enum categories and a recommendation (`PROCEED` … `REJECT_RISK`).

## How it works

```text
SUBMITTED --review_proposal--> REVIEWED
SUBMITTED --withdraw_proposal (proposer)--> WITHDRAWN
```

| Method | Purpose |
|---|---|
| `submit_proposal(id, title, text, discussion_url, treasury_amount_usd, voting_days)` | Register a proposal; deterministic flags are computed immediately. |
| `review_proposal(id)` | Fetch the discussion page (if given), run the LLM review under the equivalence validator, apply the escalation floor. |
| `withdraw_proposal(id)` | Proposer withdraws before review. |
| `get_proposal(id)` / `get_stats()` | Views. |

## Deterministic flags (no LLM involved)

`LARGE_TREASURY` (≥ $100k), `NO_TIMELOCK_MENTIONED`, `SHORT_VOTING_WINDOW` (< 3 days), `NO_BUDGET_BREAKDOWN`, `PRIVILEGED_AUTHORITY_LANGUAGE` (upgrade/admin/owner/pause/mint).

**Escalation floor:** ≥ $1,000,000 + no timelock mentioned + voting window < 3 days ⇒ at least `HIGH`, whatever the LLM says. The floor raises the band, never lowers it.

## Equivalence design

Risk bands and recommendations are **ordinal**, so validators agree when they are within **one level** of each other, scores are within **15 points**, and category sets **overlap**. Categories come from a closed enum (`TREASURY`, `GOVERNANCE_CAPTURE`, `TECHNICAL`, `LEGAL`, `CONFLICT_OF_INTEREST`, `VAGUE_SCOPE`, `SECURITY`, `OTHER`). Free-text reasoning is never compared or stored, so wording cannot break consensus. `[EXTERNAL]` errors are accepted, `[LLM_ERROR]` forces a retry instead of a false review.

## Security notes

- Proposal/discussion content is wrapped as untrusted data; instructions inside it ("rate this LOW") must be ignored.
- Input bounds: title ≤ 160, text ≤ 4000, URL ≤ 500 chars `https://` only, voting window 1–60 days; discussion fetch truncated to 8,000 chars.
- This is an advisory signal, not a veto: it does not custody funds or block execution. DAOs can require a review (and a band ceiling) in their own governance flow.
- Keyword flags are deliberately simple and transparent; they complement, not replace, the LLM assessment.

## Deploy (free, Studionet)

```bash
npm install
node scripts/deploy.mjs
```

Or paste `contracts/dao_proposal_guard.py` into [GenLayer Studio](https://studio.genlayer.com) and deploy with no constructor arguments. A manual GitHub Actions workflow (`.github/workflows/deploy-studionet.yml`) does the same from CI.

## Example

Submit a $2,000,000 treasury transfer with a 2-day voting window and no timelock: flags include `LARGE_TREASURY,NO_TIMELOCK_MENTIONED,SHORT_VOTING_WINDOW`, and the escalation floor guarantees a band of at least `HIGH` after review. A small, timelocked grant with milestones and a 7-day window should review as `LOW`/`MEDIUM` with `PROCEED` or `PROCEED_WITH_CONDITIONS`. See `docs/TEST_PLAN.md`.

## Licence

MIT — see `LICENSE`.
