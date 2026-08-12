import os
import secrets
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token

from app import db
from app.models.user import User, UserRole
from app.services.email_service import send_reset_email

bp = Blueprint("auth", __name__)


def _create_token(user):
    return create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role.value},
    )


@bp.route("/register", methods=["POST"])
def register():
    """
    Register a new user
    ---
    tags:
      - auth
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            username:
              type: string
            email:
              type: string
            password:
              type: string
            agent_secret:
              type: string
    responses:
      201:
        description: User created, returns JWT
      400:
        description: Missing fields or user already exists
    """
    data = request.get_json(silent=True) or {}
    required = ["username", "email", "password"]
    missing = [field for field in required if field not in data]
    if missing:
        return jsonify({"error": "Missing required fields", "missing": missing}), 400

    existing = User.query.filter(
        (User.username == data["username"]) | (User.email == data["email"])
    ).first()
    if existing:
        return jsonify({"error": "Username or email already exists"}), 400

    role = UserRole.CUSTOMER
    agent_secret = data.get("agent_secret")
    expected_secret = os.getenv("AGENT_REGISTRATION_SECRET")
    if agent_secret and expected_secret and agent_secret == expected_secret:
        role = UserRole.AGENT

    user = User(
        username=data["username"],
        email=data["email"],
        role=role,
    )
    user.set_password(data["password"])

    db.session.add(user)
    db.session.commit()

    return jsonify({"access_token": _create_token(user)}), 201


@bp.route("/login", methods=["POST"])
def login():
    """
    Login a user
    ---
    tags:
      - auth
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            username:
              type: string
            password:
              type: string
    responses:
      200:
        description: Returns JWT
      400:
        description: Missing fields
      401:
        description: Invalid credentials
    """
    data = request.get_json(silent=True) or {}
    if "username" not in data or "password" not in data:
        return jsonify({"error": "Missing username or password"}), 400

    user = User.query.filter_by(username=data["username"]).first()
    if not user or not user.check_password(data["password"]):
        return jsonify({"error": "Invalid credentials"}), 401

    return jsonify({"access_token": _create_token(user)}), 200


@bp.route("/forgot-password", methods=["POST"])
def forgot_password():
    """
    Request a password reset
    ---
    tags:
      - auth
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            email:
              type: string
    responses:
      200:
        description: Reset token generated (sent by email if SMTP is configured)
      404:
        description: Email not found
    """
    data = request.get_json(silent=True) or {}
    email = data.get("email")
    if not email:
        return jsonify({"error": "Email is required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({"error": "Email not found"}), 404

    token = secrets.token_urlsafe(32)
    user.set_reset_token(token)
    db.session.commit()

    email_sent = send_reset_email(email, token)

    response = {"message": "If the email exists, a reset link was generated."}
    if not email_sent:
        response["reset_token"] = token
        response["note"] = "SMTP not configured. Use this token to reset."

    return jsonify(response), 200


@bp.route("/reset-password", methods=["POST"])
def reset_password():
    """
    Reset password using a token
    ---
    tags:
      - auth
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            token:
              type: string
            new_password:
              type: string
    responses:
      200:
        description: Password updated
      400:
        description: Invalid or expired token
    """
    data = request.get_json(silent=True) or {}
    token = data.get("token")
    new_password = data.get("new_password")

    if not token or not new_password:
        return jsonify({"error": "Token and new password are required"}), 400

    user = User.query.filter_by(reset_token=token).first()
    if not user or not user.reset_token_expires or user.reset_token_expires < datetime.now(timezone.utc):
        return jsonify({"error": "Invalid or expired token"}), 400

    user.set_password(new_password)
    user.clear_reset_token()
    db.session.commit()

    return jsonify({"message": "Password updated successfully"}), 200
