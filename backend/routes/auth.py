from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from auth.deps import get_current_user
from auth.security import create_access_token, hash_password, verify_password
from database import get_db
from schemas.user import Token, UserCreate, UserOut, user_to_out

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Database = Depends(get_db)):
    email = payload.email.lower()
    doc = {
        "name": payload.name,
        "email": email,
        "hashed_password": hash_password(payload.password),
        "role": "user",  # everyone registers as a normal user
        "created_at": datetime.now(timezone.utc),
    }
    if db.users.find_one({"email": email}):
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    try:
        doc["_id"] = db.users.insert_one(doc).inserted_id
    except DuplicateKeyError:
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    return user_to_out(doc)


@router.post("/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Database = Depends(get_db)):
    """OAuth2 password flow. The form field 'username' holds the email."""
    user = db.users.find_one({"email": form.username.lower()})
    if not user or not verify_password(form.password, user["hashed_password"]):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password",
                            headers={"WWW-Authenticate": "Bearer"})
    return Token(access_token=create_access_token(str(user["_id"])))


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(get_current_user)):
    return user_to_out(user)
