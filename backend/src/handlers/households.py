"""Shared family ledger: several people in one household.

GET  /me                -> who am I, which household (or null)
POST /households        {"name"}         -> create one; you become its first member
POST /households/join   {"invite_code"}  -> join with the 6-letter code
"""

from handlers.http import api, store


@api
def me(request):
    household_id = store().household_of(request.user_id)
    household = store().get_household(household_id) if household_id else None
    return {"user_id": request.user_id, "email": request.email, "household": household}


@api
def create(request):
    name = request.require("name")[:80]
    return 201, store().create_household(request.user_id, name, request.email)


@api
def join(request):
    return store().join_household(request.user_id, request.require("invite_code"), request.email)
