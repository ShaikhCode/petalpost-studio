export default function sitemap() {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return [
    { url: domain ? "https://" + domain + "/" : "http://localhost:3000/" },
  ];
}
