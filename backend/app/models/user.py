import enum
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy.dialects.postgresql import UUID
from werkzeug.security import check_password_hash, generate_password_hash

from app import db


class UserRole(enum.Enum):
    CUSTOMER = "customer"
    AGENT = "agent"


class User(db.Model):
    """Modelo de usuario con roles, contraseña hasheada y recuperación."""

    __tablename__ = "users"

    id = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = db.Column(db.String(255), unique=True, nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(
        db.Enum(UserRole, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=UserRole.CUSTOMER,
    )
    reset_token = db.Column(db.String(255), unique=True, nullable=True)
    reset_token_expires = db.Column(db.DateTime(timezone=True), nullable=True)
    created_at = db.Column(
        db.DateTime(timezone=True), default=db.func.now(), nullable=False
    )

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def set_reset_token(self, token: str, hours: int = 1) -> None:
        self.reset_token = token
        self.reset_token_expires = datetime.now(timezone.utc) + timedelta(hours=hours)

    def clear_reset_token(self) -> None:
        self.reset_token = None
        self.reset_token_expires = None

    def __repr__(self):
        return f"<User {self.username} ({self.role.value})>"
