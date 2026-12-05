import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_TZ, dateInTz } from "./dates";

/** The user's time zone, reported by the browser in a cookie. */
export async function getTz(): Promise<string> {
  const tz = (await cookies()).get("tz")?.value;
  return tz ? decodeURIComponent(tz) : DEFAULT_TZ;
}

export async function getToday(): Promise<string> {
  return dateInTz(new Date(), await getTz());
}
