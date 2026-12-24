
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db import get_db
from app.models import User, UserProfile
from app.schemas.auth import (
    AuthResponse,
    EvalTokenRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UpdateProfileRequest,
    UserProfileResponse,
    UserResponse,
)

router = APIRouter(prefix="/api", tags=["authentication"])


def serialize_user(user: User) -> UserResponse:
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        profile=UserProfileResponse(
            address=user.profile.address,
            city=user.profile.city,
            diet=user.profile.diet,
            allergens=user.profile.allergens,
            default_budget=user.profile.default_budget,
        ),
    )


@router.post(
    "/auth/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists",
        )

    user = User(
        id=str(uuid4()),
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        profile=UserProfile(
            address=payload.profile.address,
            city=payload.profile.city,
            diet=payload.profile.diet,
            allergens=payload.profile.allergens,
            default_budget=payload.profile.default_budget,
        ),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return AuthResponse(
        access_token=create_access_token(user.id),
        user=serialize_user(user),
    )


@router.post("/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.email == payload.email)
        .first()
    )

    if (
        user is None
        or not user.is_active
        or not verify_password(payload.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=401,
            detail="Incorrect email or password",
        )

    return AuthResponse(
        access_token=create_access_token(user.id),
        user=serialize_user(user),
    )


@router.post("/eval/token", response_model=TokenResponse)
def create_eval_token(
    payload: EvalTokenRequest,
    db: Session = Depends(get_db),
):
    try:
        profile_data = payload.resolved_profile()
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    user_id = str(uuid4())
    default_address = profile_data.address or f"100 MG Road, {profile_data.city}"

    user = User(
        id=user_id,
        name="Evaluation User",
        email=f"eval-{user_id}@twiggy.local",
        password_hash=hash_password(str(uuid4())),
        profile=UserProfile(
            address=default_address,
            city=profile_data.city,
            diet=profile_data.diet,
            allergens=profile_data.allergens,
            default_budget=profile_data.budget,
        ),
    )

    db.add(user)
    db.commit()

    return TokenResponse(token=create_access_token(user_id))


@router.get("/auth/me", response_model=UserResponse)
def get_my_profile(user: User = Depends(get_current_user)):
    return serialize_user(user)


@router.put("/auth/me", response_model=UserResponse)
def update_my_profile(
    payload: UpdateProfileRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if payload.name is not None:
        user.name = payload.name

    if user.profile is None:
        user.profile = UserProfile(
            city=payload.city or "Bengaluru",
            diet=payload.diet or "veg",
            allergens=payload.allergens or [],
            default_budget=payload.default_budget or 500,
            address=payload.address,
        )
    else:
        if payload.address is not None:
            user.profile.address = payload.address.strip() or None
        if payload.city is not None:
            user.profile.city = payload.city
        if payload.diet is not None:
            user.profile.diet = payload.diet
        if payload.allergens is not None:
            user.profile.allergens = payload.allergens
        if payload.default_budget is not None:
            user.profile.default_budget = payload.default_budget

    db.commit()
    db.refresh(user)
    return serialize_user(user)
