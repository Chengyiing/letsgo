import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function Home() {
  const store = await cookies();
  redirect(store.get(SESSION_COOKIE) ? "/discover" : "/login");
}
