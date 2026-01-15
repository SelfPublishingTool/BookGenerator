# Frontend

Responsibility:
- React + TypeScript app using Tailwind CSS for styling.
- Hosts the visual editor UI and project management UX.
- Communicates with `backend` API for auth, project persistence, and export jobs.

Setup:
- Uses Vite as bundler.
- Keep UI-free editor logic inside `../editor` package (imported as a workspace package).
