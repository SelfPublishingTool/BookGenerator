You are a senior full-stack engineer and product architect.

Build a professional-grade Canva-style web application for creating Amazon KDP books (Kindle, Paperback, Hardcover).

GOAL
Create a web app that allows users to visually design cookbook interiors using drag-and-drop, based on fixed templates, and export 100% KDP-compliant files.

TECH STACK
- Frontend: React + TypeScript + Tailwind
- Editor: Canvas/SVG based layout engine (absolute positioning)
- Backend: Node.js + Express
- Storage: PostgreSQL (projects) + local/cloud storage (images)
- AI: OpenAI API for parsing and metadata generation

CORE FEATURES
1. Canva-style editor
   - Drag & drop text, images, icons
   - Fixed page size based on KDP trim size
   - Safe margins + bleed guides
   - Zoom, snap-to-grid, undo/redo
   - Live preview mode (Print / Kindle)

2. Templates (Cookbooks focus)
   - Prebuilt recipe templates
   - User can save custom templates
   - Template defines:
     - Fonts
     - Colors
     - Margins
     - Icons
     - Sections (Title, Image, Yield, Prep Time, Ingredients, Directions, Nutrition)

3. Image-based template extraction
   - User uploads a recipe page image
   - System extracts:
     - Color palette
     - Margins
     - Layout structure
     - Icon positions
   - Generates a reusable template matching the uploaded design

4. Document import → AI database
   - Upload DOC / DOCX / TXT
   - AI parses chapters and recipes
   - Creates:
     - Chapters
     - Recipe records
     - Pages auto-filled using selected template

5. Recipe structure
   Each recipe page must support:
   - Header image
   - Metadata icons (yield, prep time, cook time, cost)
   - Ingredients section
   - Directions section
   - Nutrition facts footer

6. Export (MANDATORY)
   - Print PDF (Paperback & Hardcover)
     - Correct trim size
     - Optional bleed
     - Fonts embedded
     - 300 DPI images
     - No crop marks
   - EPUB for Kindle
     - Reflowable
     - Auto TOC
     - KDP compliant HTML/CSS

7. Metadata generator
   - AI suggests:
     - Title
     - Subtitle
     - Description
     - Keywords
     - Categories

PROJECT STRUCTURE
- /frontend
- /backend
- /editor
- /templates
- /export
- /ai

DELIVERABLES
1. Initial folder structure
2. Core editor architecture
3. Template data schema
4. Recipe data model
5. Export pipeline (PDF + EPUB)
6. Step-by-step implementation plan

DO NOT generate mockups.
DO NOT simplify features.
Build this as a real SaaS-ready product.
