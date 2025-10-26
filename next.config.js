/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["cheerio", "undici", "node-cron"]
  }
};

module.exports = nextConfig;
