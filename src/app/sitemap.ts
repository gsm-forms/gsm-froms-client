import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** 로그인 없이 볼 수 있는 화면은 로그인 화면뿐이다 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/login` }];
}
