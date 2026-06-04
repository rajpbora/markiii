/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ensure the deterministic rulebook (and future fixtures) are traced into
  // serverless functions so `data/rulebook.json` is readable at runtime on Vercel.
  outputFileTracingIncludes: {
    '/api/route-activity': ['./data/**'],
    '/api/health': ['./data/**'],
  },
};

export default nextConfig;
