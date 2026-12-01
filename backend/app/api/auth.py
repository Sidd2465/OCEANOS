from datetime import datetime, timedelta, timezone
from uuid import UUID

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from jwt import InvalidTokenError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_jwt_secret_key, settings
from app.db.database import get_db
from app.models.user import AccountStatus, User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest, UserResponse

router = APIRouter(prefix="/auth", tags=["authentication"])

SESSION_COOKIE = "oceanos_session"
SESSION_COOKIE_PATH = "/api"
SESSION_DURATION = timedelta(hours=12)
REMEMBERED_SESSION_DURATION = timedelta(days=30)
password_hasher = PasswordHasher()


def _create_access_token(user: User, duration: timedelta) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {"sub": str(user.id), "iat": now, "exp": now + duration},
        get_jwt_secret_key(),
        algorithm="HS256",
    )


def _set_session_cookie(response: Response, token: str, remember_me: bool) -> None:
    duration = REMEMBERED_SESSION_DURATION if remember_me else SESSION_DURATION
    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        max_age=int(duration.total_seconds()) if remember_me else None,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path=SESSION_COOKIE_PATH,
    )


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"code": "invalid_credentials", "message": "Email or password is incorrect."},
    )


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    token = request.cookies.get(SESSION_COOKIE)
    if token is None:
        raise _unauthorized()

    try:
        claims = jwt.decode(
            token,
            get_jwt_secret_key(),
            algorithms=["HS256"],
            options={"require": ["exp", "sub"]},
        )
        user_id = UUID(claims["sub"])
    except (InvalidTokenError, ValueError, TypeError):
        raise _unauthorized() from None

    user = db.scalar(select(User).where(User.id == user_id))
    if user is None or user.status != AccountStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "account_unavailable", "message": "This account cannot access OCEANOS."},
        )
    return user


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> User:
    user = User(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=password_hasher.hash(payload.password.get_secret_value()),
        role=UserRole.USER,
        status=AccountStatus.PENDING,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "email_in_use", "message": "An account with that email already exists."},
        ) from None
    db.refresh(user)
    return user


@router.post("/login", response_model=UserResponse)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> User:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None:
        raise _unauthorized()

    try:
        password_hasher.verify(user.password_hash, payload.password.get_secret_value())
    except VerificationError:
        raise _unauthorized() from None

    if user.status == AccountStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "account_pending",
                "message": "Your account is awaiting administrator approval.",
            },
        )
    if user.status == AccountStatus.REJECTED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "account_rejected",
                "message": "Your account request was not approved. Contact an administrator.",
            },
        )

    duration = REMEMBERED_SESSION_DURATION if payload.remember_me else SESSION_DURATION
    _set_session_cookie(response, _create_access_token(user, duration), payload.remember_me)
    return user


@router.get("/me", response_model=UserResponse)
def get_me(user: User = Depends(get_current_user)) -> User:
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> Response:
    response.delete_cookie(
        key=SESSION_COOKIE,
        path=SESSION_COOKIE_PATH,
        secure=settings.COOKIE_SECURE,
        httponly=True,
        samesite=settings.COOKIE_SAMESITE,
    )
    response.status_code = status.HTTP_204_NO_CONTENT
    return response
