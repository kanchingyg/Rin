import { and, count, eq } from "drizzle-orm";
import { comments, feeds, friends, hashtags, moments } from "../db/schema";

export interface ContentStatsResponse {
  generatedAt: string;
  feeds: {
    total: number;
    published: number;
    draft: number;
    unlisted: number;
  };
  comments: number;
  hashtags: number;
  friends: {
    accepted: number;
    pending: number;
  };
  moments: number;
}

type CountRow = { count: number };

async function scalarCount(query: Promise<CountRow[]>): Promise<number> {
  const rows = await query;
  return Number(rows[0]?.count ?? 0);
}

/**
 * Read-only admin summary of blog content volume from D1.
 * No secrets; counts only.
 */
export async function buildContentStatsResponse(db: any): Promise<ContentStatsResponse> {
  const [
    feedsTotal,
    feedsPublished,
    feedsDraft,
    feedsUnlisted,
    commentsTotal,
    hashtagsTotal,
    friendsAccepted,
    friendsPending,
    momentsTotal,
  ] = await Promise.all([
    scalarCount(db.select({ count: count() }).from(feeds)),
    scalarCount(
      db
        .select({ count: count() })
        .from(feeds)
        .where(and(eq(feeds.draft, 0), eq(feeds.listed, 1))),
    ),
    scalarCount(db.select({ count: count() }).from(feeds).where(eq(feeds.draft, 1))),
    scalarCount(
      db
        .select({ count: count() })
        .from(feeds)
        .where(and(eq(feeds.draft, 0), eq(feeds.listed, 0))),
    ),
    scalarCount(db.select({ count: count() }).from(comments)),
    scalarCount(db.select({ count: count() }).from(hashtags)),
    scalarCount(db.select({ count: count() }).from(friends).where(eq(friends.accepted, 1))),
    scalarCount(db.select({ count: count() }).from(friends).where(eq(friends.accepted, 0))),
    scalarCount(db.select({ count: count() }).from(moments)),
  ]);

  return {
    generatedAt: new Date().toISOString(),
    feeds: {
      total: feedsTotal,
      published: feedsPublished,
      draft: feedsDraft,
      unlisted: feedsUnlisted,
    },
    comments: commentsTotal,
    hashtags: hashtagsTotal,
    friends: {
      accepted: friendsAccepted,
      pending: friendsPending,
    },
    moments: momentsTotal,
  };
}
