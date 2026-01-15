# Backend

Responsibility:
- Node.js + Express API to handle authentication, project persistence (PostgreSQL), and export orchestration.
- Exposes REST endpoints for project CRUD, templates, uploads, and export job submission.
- Handles file storage (local or cloud) and queues export tasks to `export` service.

Notes:
- Keep heavy CPU-bound export work in separate worker processes or containerized `export` package.
