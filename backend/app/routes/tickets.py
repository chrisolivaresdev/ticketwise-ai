from datetime import datetime, timezone
from uuid import UUID

from flask import Blueprint, abort, g, jsonify, request

from app import db, tickets_created
from app.models.ticket import SentimentEnum, StatusEnum, Ticket, UrgencyEnum
from app.services.ai_service import process_ticket_with_ai
from app.utils.auth_utils import role_required

bp = Blueprint("tickets", __name__)


def _ticket_to_dict(ticket):
    return {
        "id": str(ticket.id),
        "customer_name": ticket.customer_name,
        "email": ticket.email,
        "subject": ticket.subject,
        "description": ticket.description,
        "category": ticket.category,
        "urgency": ticket.urgency.value,
        "sentiment": ticket.sentiment.value,
        "status": ticket.status.value,
        "ai_draft_response": ticket.ai_draft_response,
        "final_response": ticket.final_response,
        "user_id": str(ticket.user_id),
        "assigned_to": str(ticket.assigned_to) if ticket.assigned_to else None,
        "created_at": ticket.created_at.isoformat() if ticket.created_at else None,
        "updated_at": ticket.updated_at.isoformat() if ticket.updated_at else None,
    }


@bp.route("/tickets", methods=["GET"])
@role_required(["customer", "agent"])
def list_tickets():
    """
    List tickets
    ---
    tags:
      - tickets
    responses:
      200:
        description: List of tickets
    """
    query = Ticket.query
    if g.current_user.role.value == "customer":
        query = query.filter_by(user_id=g.current_user.id)
    tickets = query.order_by(Ticket.created_at.desc()).all()
    return jsonify([_ticket_to_dict(t) for t in tickets])


@bp.route("/tickets", methods=["POST"])
@role_required(["customer"])
def create_ticket():
    """
    Create a new ticket
    ---
    tags:
      - tickets
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            customer_name:
              type: string
            email:
              type: string
            subject:
              type: string
            description:
              type: string
            category:
              type: string
    responses:
      201:
        description: Ticket created
      400:
        description: Missing required fields
    """
    data = request.get_json(silent=True) or {}
    required = ["customer_name", "email", "subject", "description", "category"]
    missing = [field for field in required if field not in data]
    if missing:
        return jsonify({"error": "Missing required fields", "missing": missing}), 400

    try:
        ticket = Ticket(
            customer_name=data["customer_name"],
            email=data["email"],
            subject=data["subject"],
            description=data["description"],
            category=data["category"],
            user_id=g.current_user.id,
            urgency=UrgencyEnum.MEDIUM,
            sentiment=SentimentEnum.NEUTRAL,
            status=StatusEnum.OPEN,
        )
        db.session.add(ticket)
        db.session.commit()

        tickets_created.inc()

        ai_result = process_ticket_with_ai(
            subject=ticket.subject,
            description=ticket.description,
            category=ticket.category,
        )

        try:
            ticket.urgency = UrgencyEnum(ai_result["urgency"])
            ticket.sentiment = SentimentEnum(ai_result["sentiment"])
            ticket.ai_draft_response = ai_result["draft_response"]
            ticket.updated_at = datetime.now(timezone.utc)
            db.session.commit()
        except Exception:
            db.session.rollback()

        return jsonify(_ticket_to_dict(ticket)), 201
    except Exception:
        db.session.rollback()
        raise


@bp.route("/tickets/<uuid:id>", methods=["GET"])
@role_required(["customer", "agent"])
def get_ticket(id):
    """
    Get a single ticket by ID
    ---
    tags:
      - tickets
    parameters:
      - in: path
        name: id
        type: string
        required: true
    responses:
      200:
        description: Ticket detail
      403:
        description: Forbidden
      404:
        description: Ticket not found
    """
    try:
        ticket = Ticket.query.get_or_404(id)
    except Exception:
        abort(404)

    if (
        g.current_user.role.value == "customer"
        and ticket.user_id != g.current_user.id
    ):
        return jsonify({"error": "Forbidden"}), 403

    return jsonify(_ticket_to_dict(ticket))


@bp.route("/tickets/<uuid:id>/regenerate", methods=["POST"])
@role_required(["agent"])
def regenerate_ai_draft(id):
    """
    Regenerate the AI draft for a ticket
    ---
    tags:
      - tickets
    parameters:
      - in: path
        name: id
        type: string
        required: true
    responses:
      200:
        description: AI draft regenerated
      404:
        description: Ticket not found
    """
    try:
        ticket = Ticket.query.get_or_404(id)
    except Exception:
        abort(404)

    try:
        ai_result = process_ticket_with_ai(
            subject=ticket.subject,
            description=ticket.description,
            category=ticket.category,
        )
        ticket.urgency = UrgencyEnum(ai_result["urgency"])
        ticket.sentiment = SentimentEnum(ai_result["sentiment"])
        ticket.ai_draft_response = ai_result["draft_response"]
        ticket.updated_at = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify(_ticket_to_dict(ticket))
    except Exception:
        db.session.rollback()
        raise


@bp.route("/tickets/<uuid:id>", methods=["PUT"])
@role_required(["agent"])
def update_ticket(id):
    """
    Update a ticket (status and final response)
    ---
    tags:
      - tickets
    parameters:
      - in: path
        name: id
        type: string
        required: true
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            status:
              type: string
            final_response:
              type: string
    responses:
      200:
        description: Ticket updated
      400:
        description: Invalid status or no data
      404:
        description: Ticket not found
    """
    try:
        ticket = Ticket.query.get_or_404(id)
    except Exception:
        abort(404)

    data = request.get_json(silent=True) or {}
    if not data:
        return jsonify({"error": "No data provided"}), 400

    try:
        if "status" in data:
            try:
                ticket.status = StatusEnum(data["status"])
            except ValueError:
                return jsonify({"error": "Invalid status value"}), 400

        if "final_response" in data:
            ticket.final_response = data["final_response"]

        ticket.assigned_to = g.current_user.id
        ticket.updated_at = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify(_ticket_to_dict(ticket))
    except Exception:
        db.session.rollback()
        raise


@bp.route("/health/ai", methods=["GET"])
def ai_health():
    """
    Validate that the AI service is reachable
    ---
    tags:
      - monitoring
    responses:
      200:
        description: AI health status
    """
    import os

    from app.services.ai_service import DEFAULTS, process_ticket_with_ai

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return jsonify({"connected": False, "error": "GEMINI_API_KEY not configured"}), 200

    try:
        result = process_ticket_with_ai(
            subject="AI connectivity test",
            description="This is a test to verify the Gemini API connection.",
            category="General",
        )
        connected = result["draft_response"] != DEFAULTS["draft_response"]
        return jsonify(
            {
                "connected": connected,
                "gemini_api_key_set": True,
                "sample": result["draft_response"][:200] if connected else None,
                "error": None if connected else "Gemini returned the fallback response. Check API key and connectivity.",
            }
        ), 200
    except Exception as exc:
        return jsonify({"connected": False, "error": str(exc)}), 200


@bp.route("/fail", methods=["GET"])
def fail_endpoint():
    """
    Fail endpoint for testing alerts
    ---
    tags:
      - monitoring
    responses:
      500:
        description: Always fails
    """
    return {"error": "This endpoint always fails for testing purposes"}, 500
