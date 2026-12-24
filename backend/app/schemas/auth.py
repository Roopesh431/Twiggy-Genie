
from typing import Literal

from pydantic import BaseModel, Field, field_validator

Diet = Literal["veg", "jain", "eggetarian", "nonveg"]


class ProfileInput(BaseModel):
    address: str | None = Field(default=None, max_length=500)
    city: str = Field(min_length=2, max_length=80)
    diet: Diet
    allergens: list[str] = Field(default_factory=list)
    default_budget: int = Field(default=500, ge=1, le=100000)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    profile: ProfileInput

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value or value.startswith("@") or value.endswith("@"):
            raise ValueError("A valid email address is required")
        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


class EvalProfileInput(BaseModel):
    diet: Diet
    allergens: list[str] = Field(default_factory=list)
    city: str = Field(min_length=2, max_length=80)
    budget: int = Field(default=500, ge=1, le=100000)
    address: str | None = Field(default=None, max_length=500)


class EvalTokenRequest(BaseModel):
    # Support both {"diet": ...} (eval contract) and {"profile": {"diet": ...}}
    profile: EvalProfileInput | None = None
    diet: Diet | None = None
    allergens: list[str] = Field(default_factory=list)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    budget: int = Field(default=500, ge=1, le=100000)
    address: str | None = Field(default=None, max_length=500)

    def resolved_profile(self) -> EvalProfileInput:
        if self.profile is not None:
            return self.profile
        if self.diet is None or self.city is None:
            raise ValueError("diet and city are required")
        return EvalProfileInput(
            diet=self.diet,
            allergens=self.allergens,
            city=self.city,
            budget=self.budget,
            address=self.address,
        )


class TokenResponse(BaseModel):
    token: str


class UserProfileResponse(BaseModel):
    address: str | None
    city: str
    diet: Diet
    allergens: list[str]
    default_budget: int


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    profile: UserProfileResponse


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class UpdateProfileRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    address: str | None = Field(default=None, max_length=500)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    diet: Diet | None = None
    allergens: list[str] | None = None
    default_budget: int | None = Field(default=None, ge=1, le=100000)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = " ".join(value.split())
        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters")
        return value
