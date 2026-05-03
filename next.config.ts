import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Kakao 이미지 도메인 허용 (장소 이미지 사용 시)
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.kakaocdn.net',
      },
    ],
  },
};

export default nextConfig;
