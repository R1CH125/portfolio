const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** Where the site lives. Vercel sets the host when it builds. */
export const siteUrl = host ? `https://${host}` : "http://localhost:3000";
