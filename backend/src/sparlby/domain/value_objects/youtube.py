"""Immutable metadata for one approved YouTube upload."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, StrictBool, field_validator


class YouTubeOptions(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")
    title: str
    privacy: Literal["private", "unlisted", "public"]
    made_for_kids: StrictBool
    altered_or_synthetic: StrictBool

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        value = value.strip()
        if not 1 <= len(value) <= 100 or any(c in value for c in "<>\x00\r\n"):
            raise ValueError("Enter a YouTube title of 1-100 characters without < or >.")
        return value


def description_for(body: str, hashtags: list[str], link: str | None) -> str:
    parts = [body.strip()]
    if hashtags:
        parts.append(" ".join(f"#{tag.lstrip('#')}" for tag in hashtags))
    if link and link not in body:
        parts.append(link)
    return "\n\n".join(p for p in parts if p)


def valid_description(value: str) -> bool:
    return len(value.encode("utf-8")) <= 5000 and not any(c in value for c in "<>\x00")
