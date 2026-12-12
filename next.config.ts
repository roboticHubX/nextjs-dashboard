import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  experimental: {
    serverActions: {
      // Customer profile images are up to 2 MB, plus the other form fields.
      bodySizeLimit: '3mb',
    },
  },
};

export default nextConfig;
