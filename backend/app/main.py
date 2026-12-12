"""FastAPI application entrypoint with security headers, request IDs, and rate limiting."""

import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import (
    auth,
    documents,
    health,
    intelligence,
    projects,
    research,
    security_center,
    users,
)
from app.core.config import get_settings
from app.core.exceptions import RateLimitError, register_exception_handlers
from app.core.logging_config import configure_logging, request_id_ctx
from app.core.security import rate_limiter
from app.database.session import init_db

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging("DEBUG" if settings.debug else "INFO")
    settings.upload_path.mkdir(parents=True, exist_ok=True)
    init_db()
    logger.info("DocuMind AI backend initialized (env=%s)", settings.app_env)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    rate_limiter.max_requests = settings.rate_limit_requests_per_minute

    app = FastAPI(
        title=settings.app_name,
        version="0.2.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    )

    @app.middleware("http")
    async def request_context_and_security_middleware(request: Request, call_next):
        req_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = req_id
        token = request_id_ctx.set(req_id)
        start = time.perf_counter()
        try:
            if request.url.path not in {"/health", "/ready"}:
                client_host = request.client.host if request.client else "unknown"
                rate_limiter.check(client_host)
            response = await call_next(request)
        except RateLimitError as exc:
            logger.warning("Handled error [%s]: %s", exc.error_code, exc.message)
            response = JSONResponse(
                status_code=exc.status_code,
                content={
                    "error": exc.error_code,
                    "message": exc.detail,
                    "request_id": req_id,
                },
                headers={"Retry-After": "60"},
            )
        finally:
            elapsed_ms = (time.perf_counter() - start) * 1000.0
            logger.info("%s %s (%.1fms)", request.method, request.url.path, elapsed_ms)
            request_id_ctx.reset(token)

        response.headers["X-Request-ID"] = req_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    register_exception_handlers(app)

    app.include_router(health.router)
    app.include_router(auth.router, prefix=settings.api_v1_prefix)
    app.include_router(documents.router, prefix=settings.api_v1_prefix)
    app.include_router(research.router, prefix=settings.api_v1_prefix)
    app.include_router(projects.router, prefix=settings.api_v1_prefix)
    app.include_router(security_center.router, prefix=settings.api_v1_prefix)
    app.include_router(users.router, prefix=settings.api_v1_prefix)
    app.include_router(intelligence.router, prefix=settings.api_v1_prefix)

    return app


app = create_app()
