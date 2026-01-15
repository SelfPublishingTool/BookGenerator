#!/usr/bin/env bash
set -e

echo "This script creates the PostgreSQL database (local dev)."
DB_URL=${DATABASE_URL:-postgres://postgres:postgres@localhost:5432}
DB_NAME=${1:-tool_creazione_libri}

psql ${DB_URL} -c "CREATE DATABASE ${DB_NAME};" || echo "Database may already exist."

echo "Done."
