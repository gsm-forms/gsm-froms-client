import { proxyDiscord } from "@/lib/discord-proxy";
import type { NextRequest } from "next/server";

export const GET = (request: NextRequest) => proxyDiscord(request, "authorize");
