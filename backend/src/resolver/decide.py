"""Turn candidate scores into a decision: link, ask the user, or create a new family.

A wrong merge is worse than a duplicate: a merge silently corrupts the ledger,
while a duplicate is visible and easy to fix. So we only auto-link when the
best match is strong *and* clearly ahead of the runner-up.
"""

from dataclasses import replace

from models import Family, MatchResult, Mention
from resolver.score import alias_key, rank

AUTO_LINK = 0.85   # top score needed to link without asking
MIN_LEAD = 0.15    # ...and how far ahead of the runner-up it must be
ASK_USER = 0.50    # below this, nothing is plausible enough to suggest as the answer


def resolve(mention: Mention, families: list[Family]) -> MatchResult:
    candidates = rank(mention, families)
    if not candidates:
        return MatchResult(decision="new_family", candidates=[])

    # A weak but uncontradicted match ("Rakesh uncle" → Rakesh Sharma) is worth
    # asking about; only weak *and* contradicted ones mean "probably someone new".
    plausible = candidates[0].score >= ASK_USER or candidates[0].conflicts == 0
    if not plausible:
        # Weak candidates are still returned so the review screen can offer them.
        return MatchResult(decision="new_family", candidates=candidates)

    top = candidates[0].score
    runner_up = candidates[1].score if len(candidates) > 1 else 0.0
    if top >= AUTO_LINK and top - runner_up >= MIN_LEAD:
        return MatchResult(decision="auto_link", candidates=candidates)
    return MatchResult(decision="ask_user", candidates=candidates)


def learn_alias(family: Family, mention: Mention) -> Family:
    """Remember how the user described this family, once they confirm the match."""
    key = alias_key(mention)
    if not key or key in family.aliases:
        return family
    return replace(family, aliases=[*family.aliases, key])
