from typing import Literal

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=1, max_length=200)


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=1, max_length=200)


class ContactUpdate(BaseModel):
    email: str | None = Field(default=None, max_length=254)
    email_enabled: bool = True
    user_name: str | None = Field(default=None, max_length=200)
    tm_name: str | None = Field(default=None, max_length=200)


class TestNotificationRequest(BaseModel):
    channel: Literal["email", "telegram"]
