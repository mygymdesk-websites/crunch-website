import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * The V2 sitemap (client templates, 13 Dec 2026) renames /packages to
   * /memberships. Old links, ads and search results keep working.
   */
  async redirects() {
    return [
      { source: "/packages", destination: "/memberships", permanent: true },
    ];
  },
};

export default nextConfig;
