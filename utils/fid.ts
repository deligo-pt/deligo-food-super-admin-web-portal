import { installations } from "@/config/firebase";
import { getId } from "firebase/installations";

/**
 * This browser's Firebase Installation ID (FID), sent to the backend as `fid`
 * on login and on `/auth/update-fcm-token`. Needs no notification permission.
 * Returns null on the server, on failure, or after 5 s, so login is never blocked.
 */
export async function getFid(): Promise<string | null> {
  if (typeof window === "undefined" || !installations) return null;

  try {
    const fid = await Promise.race([
      getId(installations),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000)),
    ]);
    return fid || null;
  } catch (error) {
    console.warn("[FCM] Firebase Installation ID failed:", error);
    return null;
  }
}
