import enum
import uuid

from sqlalchemy.dialects.postgresql import UUID

from app import db


class UrgencyEnum(enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class SentimentEnum(enum.Enum):
    ANGRY = "Angry"
    NEUTRAL = "Neutral"
    HAPPY = "Happy"


class StatusEnum(enum.Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"


class Ticket(db.Model):
    """Modelo completo de Ticket para TicketWise AI."""

    __tablename__ = "tickets"

    id = db.Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    customer_name = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(255), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(50), nullable=False)
    urgency = db.Column(
        db.Enum(UrgencyEnum, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=UrgencyEnum.MEDIUM,
    )
    sentiment = db.Column(
        db.Enum(SentimentEnum, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=SentimentEnum.NEUTRAL,
    )
    status = db.Column(
        db.Enum(StatusEnum, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=StatusEnum.OPEN,
    )
    ai_draft_response = db.Column(db.Text, nullable=True)
    final_response = db.Column(db.Text, nullable=True)
    user_id = db.Column(
        UUID(as_uuid=True),
        db.ForeignKey("users.id"),
        nullable=False,
    )
    assigned_to = db.Column(
        UUID(as_uuid=True),
        db.ForeignKey("users.id"),
        nullable=True,
    )
    user = db.relationship(
        "User",
        foreign_keys=[user_id],
        backref="tickets",
    )
    assigned_user = db.relationship(
        "User",
        foreign_keys=[assigned_to],
    )
    created_at = db.Column(
        db.DateTime(timezone=True), default=db.func.now(), nullable=False
    )
    updated_at = db.Column(
        db.DateTime(timezone=True),
        default=db.func.now(),
        onupdate=db.func.now(),
        nullable=False,
    )

    def __repr__(self):
        return f"<Ticket {self.id} - {self.subject[:30]}>"
