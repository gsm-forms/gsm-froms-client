/** 검색·링크 미리보기에 쓰는 사이트 정보. 서버에서만 읽는다 */
export const SITE_NAME = "GSM Forms";
export const SITE_DESCRIPTION = "광주소프트웨어마이스터고등학교 전용 폼 및 설문조사 서비스";

// Vercel이 넣어 주는 운영 도메인. 다른 곳에 배포하면 SITE_URL로 지정한다
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = process.env.SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000");
