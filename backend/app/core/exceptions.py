"""Domain exceptions and safe HTTP exception handlers."""

import logging

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class DocuMindError(Exception):
    """Base application exception."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code: str = "internal_error"

    def __init__(self, message: str, *, detail: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.detail = detail or message


class ValidationError(DocuMindError):
    status_code = status.HTTP_400_BAD_REQUEST
    error_code = "validation_error"


class AuthenticationError(DocuMindError):
    status_code = status.HTTP_401_UNAUTHORIZED
    error_code = "authentication_error"


class AuthorizationError(DocuMindError):
    status_code = status.HTTP_403_FORBIDDEN
    error_code = "authorization_error"


class NotFoundError(DocuMindError):
    status_code = status.HTTP_404_NOT_FOUND
    error_code = "not_found"


class RateLimitError(DocuMindError):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    error_code = "rate_limit_exceeded"


class DocumentProcessingError(DocuMindError):
    status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    error_code = "document_processing_error"


class AIProviderError(DocuMindError):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    error_code = "ai_provider_unavailable"


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers that prevent stack trace leaks."""

    @app.exception_handler(DocuMindError)
    async def handle_documind_error(request: Request, exc: DocuMindError) -> JSONResponse:
        request_id = getattr(request.state, "request_id", "-")
        logger.warning("Handled error [%s]: %s", exc.error_code, exc.message)
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error": exc.error_code,
                "message": exc.detail,
                "request_id": request_id,
            },
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        request_id = getattr(request.state, "request_id", "-")
        logger.exception("Unhandled server exception: %s", type(exc).__name__)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "error": "internal_server_error",
                "message": "An unexpected internal error occurred.",
                "request_id": request_id,
            },
        )
