/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/login", destination: "/auth/login", permanent: true },
      { source: "/register", destination: "/auth/register/institution", permanent: true },
      { source: "/admin", destination: "/admin/dashboard", permanent: false },
    ];
  },
};

module.exports = nextConfig;
