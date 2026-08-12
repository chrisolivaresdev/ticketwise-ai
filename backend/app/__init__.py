import os

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy
from flasgger import Swagger
from prometheus_client import Counter
from prometheus_flask_exporter import PrometheusMetrics

db = SQLAlchemy()
migrate = Migrate()
metrics = PrometheusMetrics.for_app_factory()
jwt = JWTManager()
tickets_created = Counter(
    "tickets_created_total",
    "Total tickets created",
)


def create_app():
    load_dotenv()

    app = Flask(__name__)
    app.url_map.strict_slashes = False
    app.config["SQLALCHEMY_DATABASE_URI"] = os.getenv("DATABASE_URL")
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY")

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    metrics.init_app(app)

    CORS(
        app,
        origins=["http://localhost:3000"],
        allow_headers=["Content-Type", "Authorization"],
    )

    from app.models import ticket, user  # noqa: F401
    from app.routes import auth, tickets
    app.register_blueprint(auth.bp, url_prefix="/auth")
    app.register_blueprint(tickets.bp, url_prefix="/api")

    Swagger(app)

    return app
