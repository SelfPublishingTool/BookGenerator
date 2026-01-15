# Export

Responsibility:
- PDF and EPUB export pipeline for KDP compliance.
- Jobs run as isolated worker processes; responsible for layout finalization, font embedding, image DPI checks, and output file generation.
- Prefer native toolchains (Puppeteer, PDF libraries, or native printing) for high-fidelity PDF generation.

Notes:
- Keep export code separate to allow horizontal scaling and resource isolation.
