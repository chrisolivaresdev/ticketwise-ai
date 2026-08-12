from app import create_app, db
from app.models.ticket import SentimentEnum, StatusEnum, Ticket, UrgencyEnum
from app.models.user import User, UserRole


def seed_tickets():
    app = create_app()

    with app.app_context():
        existing = User.query.filter_by(username="demo_customer").first()
        if existing:
            user = existing
        else:
            user = User(
                username="demo_customer",
                email="demo@example.com",
                role=UserRole.CUSTOMER,
            )
            user.set_password("password123")
            db.session.add(user)
            db.session.commit()

        tickets = [
            Ticket(
                customer_name="Alice Johnson",
                email="alice@example.com",
                subject="Cannot log in to dashboard",
                description=(
                    "I have tried resetting my password several times, "
                    "but I still cannot access my account."
                ),
                category="Technical",
                urgency=UrgencyEnum.HIGH,
                sentiment=SentimentEnum.ANGRY,
                status=StatusEnum.OPEN,
                user_id=user.id,
                ai_draft_response=(
                    "We are sorry for the inconvenience. Please try clearing "
                    "your browser cache and make sure you are using the correct email."
                ),
            ),
            Ticket(
                customer_name="Bob Smith",
                email="bob.smith@example.com",
                subject="Question about invoice",
                description=(
                    "I would like to understand the extra charge on my last invoice "
                    "from 2026-07-15."
                ),
                category="Billing",
                urgency=UrgencyEnum.MEDIUM,
                sentiment=SentimentEnum.NEUTRAL,
                status=StatusEnum.OPEN,
                user_id=user.id,
                ai_draft_response=(
                    "Thank you for reaching out. The extra charge corresponds to "
                    "an add-on purchased on July 10th."
                ),
            ),
            Ticket(
                customer_name="Carol White",
                email="carol.white@example.com",
                subject="Great support experience",
                description=(
                    "Just wanted to say thank you for the quick help I received yesterday."
                ),
                category="General",
                urgency=UrgencyEnum.LOW,
                sentiment=SentimentEnum.HAPPY,
                status=StatusEnum.RESOLVED,
                user_id=user.id,
                ai_draft_response=(
                    "Thank you for your kind words! We are glad we could help you."
                ),
                final_response=(
                    "Thank you for your feedback. Have a great day!"
                ),
            ),
        ]

        db.session.add_all(tickets)
        db.session.commit()
        print(f"Inserted {len(tickets)} sample tickets for user {user.username}.")


if __name__ == "__main__":
    seed_tickets()
