import logging

from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler


logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is None:
        logger.error(
            "Unhandled API exception",
            exc_info=(type(exc), exc, exc.__traceback__)
        )

        return Response(
            {
                "success": False,
                "error": {
                    "code": "internal_server_error",
                    "message": "An unexpected error occurred.",
                }
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    if isinstance(exc, ValidationError):
        response.data = {
            "success": False,
            "error": {
                "code": "validation_error",
                "message": "Request validation failed.",
                "details": response.data,
            }
        }

    else:
        detail = response.data.get("detail", "Request failed.")

        response.data = {
            "success": False,
            "error": {
                "code": getattr(detail, "code", "request_error"),
                "message": str(detail),
            }
        }

    return response