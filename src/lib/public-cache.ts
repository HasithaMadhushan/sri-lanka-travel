import "server-only";
import { unstable_cache } from "next/cache";

export const publicContentTag = "travel-public-content";

export function cachePublicContent<Args extends unknown[], Result>(
  name: string,
  read: (...args: Args) => Promise<Result>,
) {
  return unstable_cache(read, [name], { tags: [publicContentTag], revalidate: 300 });
}
