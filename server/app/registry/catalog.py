"""The catalogue as clients see it, generated from the registry only."""

from typing import Literal

from pydantic import BaseModel

from app.registry.nodes import Node
from app.registry.registry import Registry
from app.registry.text import Language


class CatalogOption(BaseModel):
    value: str
    label: str


class CatalogField(BaseModel):
    name: str
    label: str
    type: Literal["text", "textarea", "number", "select"]
    required: bool
    secret: bool
    placeholder: str | None = None
    options: list[CatalogOption] | None = None


class CatalogOutput(BaseModel):
    name: str
    description: str


class CatalogItem(BaseModel):
    name: str
    description: str
    fields: list[CatalogField]
    outputs: list[CatalogOutput]


class CatalogService(BaseModel):
    name: str
    title: str
    description: str
    auth: Literal["oauth2", "none"]
    provider: str | None = None
    actions: list[CatalogItem]
    reactions: list[CatalogItem]


def _item(node: Node, language: Language) -> CatalogItem:
    return CatalogItem(
        name=node.name,
        description=node.description.get(language),
        fields=[
            CatalogField(
                name=item.name,
                label=item.label.get(language),
                type=item.type,
                required=item.required,
                secret=item.secret,
                placeholder=item.placeholder.get(language) if item.placeholder else None,
                options=[
                    CatalogOption(value=option.value, label=option.label.get(language))
                    for option in item.options
                ]
                or None,
            )
            for item in node.fields
        ],
        outputs=[
            CatalogOutput(name=item.name, description=item.description.get(language))
            for item in node.outputs
        ],
    )


def build_catalog(registry: Registry, language: Language) -> list[CatalogService]:
    return [
        CatalogService(
            name=service.name,
            title=service.title.get(language),
            description=service.description.get(language),
            auth=service.auth,
            provider=service.provider,
            actions=[_item(node, language) for node in service.actions],
            reactions=[_item(node, language) for node in service.reactions],
        )
        for service in registry.services()
    ]
