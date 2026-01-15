import path from 'path';

// Export worker entry: receives job payloads (project + template) and produces files.
// Implement PDF/EPUB pipeline here. Keep heavy work isolated from the API process.

async function runJob(job: any) {
  console.log('Running export job', job.id);
  // TODO: layout composition, font embedding, image DPI validation, PDF rendering
}

export default runJob;
