#!/bin/sh
set -e

echo "Esperando a que PostgreSQL esté listo..."
# El healthcheck de docker-compose ya espera, pero lo dejamos por si acaso.

echo "Ejecutando migraciones..."
flask db upgrade

echo "Iniciando servidor Flask..."
exec flask run --host=0.0.0.0 --port=5000
