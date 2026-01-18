"""Main API router combining all v1 endpoints."""

from fastapi import APIRouter

from app.api.v1 import search, hospitals, procedures, admin, auth, bills, disputes, payments, cases, tasks

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(bills.router, prefix="/bills", tags=["Bills"])
api_router.include_router(disputes.router, prefix="/bills", tags=["Disputes"])
api_router.include_router(payments.router, tags=["Payments"])
api_router.include_router(cases.router, tags=["Cases"])
api_router.include_router(tasks.router, tags=["Tasks"])
api_router.include_router(search.router, prefix="/search", tags=["Search"])
api_router.include_router(hospitals.router, prefix="/hospitals", tags=["Hospitals"])
api_router.include_router(procedures.router, prefix="/procedures", tags=["Procedures"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin"])
