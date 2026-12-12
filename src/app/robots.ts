import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/llms.txt"],
        disallow: [
          "/api/",
          "/p/",
          "/play/",
          "/today",
          "/classes",
          "/tuition",
          "/library",
          "/exams",
          "/dashboard",
          "/settings",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
