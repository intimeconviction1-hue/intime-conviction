import { createHash } from 'node:crypto';

export const articleKey = url => createHash('sha256').update(url).digest('hex');
export function contentFingerprint(article) {
  const text = String(article.html || '').split(/<h2\b[^>]*>\s*Sources\s*<\/h2>/i)[0]
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return articleKey(JSON.stringify([article.title, article.excerpt, text]));
}

// Un article déjà connu ne repart jamais, même modifié : son accroche n'a été validée qu'une fois.
export function publicationCandidates(articles, state, now = Date.now()) {
  return articles
    .filter(a => !state.seen[articleKey(a.url)] && a.time >= now - 14 * 86400000)
    .sort((a, b) => a.time - b.time || a.url.localeCompare(b.url));
}

export function markQueued(state, article, id, now = Date.now()) {
  state.seen[articleKey(article.url)] = {
    bufferPostId: id, queuedAt: new Date(now).toISOString(), fingerprint: article.fingerprint,
    ...(Number.isFinite(article.updatedTime) ? { updatedAt: new Date(article.updatedTime).toISOString() } : {}),
  };
}
