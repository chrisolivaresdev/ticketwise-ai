from functools import wraps
from uuid import UUID

from flask import g, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from app.models.user import User


def role_required(allowed_roles):
    """Verifica JWT y rol. Guarda el usuario en g.current_user."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            identity = get_jwt_identity()

            try:
                user_id = UUID(identity) if isinstance(identity, str) else identity
            except (ValueError, TypeError):
                return jsonify({"error": "Invalid token identity"}), 401

            user = User.query.get(user_id)
            if not user:
                return jsonify({"error": "User not found"}), 401

            if user.role.value not in allowed_roles:
                return jsonify({"error": "Forbidden"}), 403

            g.current_user = user
            return fn(*args, **kwargs)

        return wrapper

    return decorator
