from __future__ import annotations

from fastapi import status


class AppException(Exception):
    """Base domain HTTP exception mapped to the standard Wanderly API envelope."""

    def __init__(self, status_code: int, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message


class BadRequestError(AppException):
    def __init__(self, message: str = "Invalid request") -> None:
        super().__init__(status.HTTP_400_BAD_REQUEST, message)


class UnauthorizedError(AppException):
    def __init__(self, message: str = "Authentication required") -> None:
        super().__init__(status.HTTP_401_UNAUTHORIZED, message)


class ForbiddenError(AppException):
    def __init__(self, message: str = "Access forbidden") -> None:
        super().__init__(status.HTTP_403_FORBIDDEN, message)


class NotFoundError(AppException):
    def __init__(self, message: str = "Resource not found") -> None:
        super().__init__(status.HTTP_404_NOT_FOUND, message)


class ConflictError(AppException):
    def __init__(self, message: str = "Resource already exists") -> None:
        super().__init__(status.HTTP_409_CONFLICT, message)


class TooManyRequestsError(AppException):
    def __init__(self, message: str = "Too many requests. Please try again shortly.") -> None:
        super().__init__(status.HTTP_429_TOO_MANY_REQUESTS, message)
