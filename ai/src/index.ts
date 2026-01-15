// AI service wrappers. Keep no direct business logic here; return normalized structures.

export async function parseDocument(buffer: Buffer): Promise<any> {
  // Accept DOCX/TXT and return parsed chapters and recipes.
  throw new Error('Not implemented');
}

export async function generateMetadata(text: string): Promise<any> {
  throw new Error('Not implemented');
}
