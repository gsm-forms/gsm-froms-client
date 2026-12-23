import type { NextConfig } from "next";

// 서버 API 주소. 브라우저는 항상 같은 출처의 /api/* 로 요청하고, Next가 서버로 넘긴다.
// 그래서 세션 쿠키(HttpOnly)와 CSRF 쿠키(__Host-csrf)가 같은 출처에서 동작한다.
const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // Tailwind v4를 Turbopack에서 처리하는 로더 (create-next-app이 넣어 준 설정)
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
