export default function globalSetup() {
  throw new Error(
    "NEBIUS_API_KEY is not set in .env.local. The Sartoflow E2E test uses live Nebius extraction " +
      "and document generation — add your key before running npm run test:e2e.",
  );
}
