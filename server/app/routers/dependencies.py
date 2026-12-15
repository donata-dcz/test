from fastapi import Request

from app.registry import Registry


def get_registry(request: Request) -> Registry:
    return request.app.state.registry
