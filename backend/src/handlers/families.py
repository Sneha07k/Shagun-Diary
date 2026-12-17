"""The family ledger.

GET  /families          -> every family with totals received / given
GET  /families/{id}     -> one family and its full history
POST /families/merge    {"keep_id", "merge_id"} -> fix a duplicate: move entries, delete the copy
"""

from collections import defaultdict
from dataclasses import asdict

from handlers.http import ApiError, api, store


def _totals(entries: list[dict]) -> dict:
    received = sum(e.get("amount") or 0 for e in entries if e.get("direction") == "received")
    given = sum(e.get("amount") or 0 for e in entries if e.get("direction") == "given")
    last = max((e["created_at"] for e in entries), default=None)
    return {"total_received": received, "total_given": given, "balance": received - given,
            "entry_count": len(entries), "last_entry_at": last}


@api
def list_all(request):
    household_id = request.household_id()
    by_family = defaultdict(list)
    for entry in store().list_entries(household_id):
        by_family[entry.get("family_id")].append(entry)
    families = [{**asdict(f), **_totals(by_family[f.family_id])} for f in store().list_families(household_id)]
    families.sort(key=lambda f: (f["last_entry_at"] or "", f["display_name"]), reverse=True)
    return {"families": families}


@api
def get(request):
    household_id, family_id = request.household_id(), request.path_params["id"]
    family = store().get_family_item(household_id, family_id)
    entries = sorted(store().list_entries(household_id, family_id), key=lambda e: e["created_at"], reverse=True)
    return {**family, **_totals(entries), "entries": [{k: v for k, v in e.items() if k != "sk"} for e in entries]}


@api
def merge(request):
    keep_id, merge_id = request.require("keep_id"), request.require("merge_id")
    if keep_id == merge_id:
        raise ApiError(400, "cannot merge a family into itself")
    household_id = request.household_id()
    keep, keep_version = store().get_family(household_id, keep_id)
    gone, gone_version = store().get_family(household_id, merge_id)
    merged = store().merge_families(household_id, keep, keep_version, gone, gone_version)
    return {"family": asdict(merged), "merged_from": merge_id}
