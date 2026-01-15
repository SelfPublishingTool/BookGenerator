# Editor (core)

Responsibility:
- Canvas/SVG-based layout engine with no UI dependencies.
- Provides APIs for page models, elements (text, image, icons), snapping, grids, undo/redo, serialization, and template application.
- Designed as a workspace package so `frontend` can import editor logic without UI coupling.

Structure:
- `src/models` - data models
- `src/engine` - layout & rendering helpers
- `src/serializers` - load/save templates and pages
