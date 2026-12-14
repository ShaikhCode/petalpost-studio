export default function robots() {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/legacy.html" },
    sitemap: domain ? "https://" + domain + "/sitemap.xml" : undefined,
  };
}
