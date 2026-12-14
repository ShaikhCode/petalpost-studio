import "./globals.css";
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata = {
  metadataBase: new URL(domain ? "https://" + domain : "http://localhost:3000"),
  title: "PetalPost — Some flowers never wilt",
  description:
    "Arrange a digital bouquet, tuck in a letter and share it for free.",
  openGraph: {
    images: ["/flowers.webp"],
    title: "A bouquet from PetalPost",
    description: "A little garden, delivered by link.",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(location.hash.startsWith('#gift'))document.documentElement.style.visibility='hidden'",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
