import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@banking/shared', '@banking/api-client'],
};

export default nextConfig;
