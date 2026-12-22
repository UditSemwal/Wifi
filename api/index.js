// Vercel runs this file as a serverless function for every /api/... request.
// It reuses the same Express app as server/src/index.js.
export { app as default } from '../server/src/app.js';
