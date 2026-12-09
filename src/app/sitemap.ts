import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/config/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/gig-bids"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/signup"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/login"), changeFrequency: "monthly", priority: 0.4 },
  ];
}
