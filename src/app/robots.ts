import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/workspace", "/api"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
