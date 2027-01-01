import { requestAuthLink } from "@/lib/auth/request-link";

export function POST(request: Request) {
  return requestAuthLink(request, "verification");
}
