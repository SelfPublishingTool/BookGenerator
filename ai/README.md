# AI

Responsibility:
- Integrations with OpenAI (or other LLMs) for parsing DOC/DOCX/TXT, metadata generation, and template inference.
- Contains safe wrappers for API calls, rate limiting, caching, and mapping AI outputs to internal models.

Security:
- Keep API keys in environment variables and do not commit them.
