import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// /forms/ 는 막지 않는다. 막으면 카카오톡처럼 robots.txt를 지키는 곳에서 응답 링크 미리보기가 안 나온다.
// 로그인이 필요한 화면은 (app)/layout 의 noindex 로 검색에서 뺀다
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/dev/", "/login/start"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
