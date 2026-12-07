import logging
import time

logger = logging.getLogger("stockflow.api")


class APILoggingMiddleware:

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        start_time = time.perf_counter()

        response = self.get_response(request)

        if request.path.startswith("/api/"):
            duration = (time.perf_counter() - start_time) * 1000

            if response.status_code >= 500:
                level = logging.ERROR
            elif response.status_code >= 400:
                level = logging.WARNING
            else:
                level = logging.INFO

            logger.log(
                level,
                "%s %s | Status: %s | Duration: %.2f ms",
                request.method,
                request.path,
                response.status_code,
                duration,
            )

        return response