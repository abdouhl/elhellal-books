// Snapshots what this site needs from the sibling repos into src/data/sister.json:
// - bios: authors that have a page on biographies.elhellal.com (name, photo, tagline)
// - quoteAuthors: author slugs that have a page on quotes.elhellal.com
// - quotes: per quotes.elhellal.com book slug, its quote count, total likes and top quotes
// Cloudflare builds don't have the sibling repos, so the snapshot is committed.
// Run after the quotes or biographies data changes:  node scripts/sync-sister.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dev = join(root, "..");
const read = (p) => JSON.parse(readFileSync(p, "utf8"));

const books = read(join(root, "src/data/books.json"));
const authors = read(join(dev, "elhellal-biographies/src/data/authors.json"));
const quotesData = read(join(dev, "elhellal-quotes/src/data/quotes.json"));

const wantedAuthors = new Set(books.map((b) => b.authorSlug));
const wantedBooks = new Set(books.map((b) => b.quotesSlug).filter(Boolean));

const bios = {};
for (const a of authors) {
    if (!wantedAuthors.has(a.slug)) continue;
    bios[a.slug] = { name: a.name, ...(a.image ? { image: a.image } : {}), ...(a.tagline ? { tagline: a.tagline } : {}) };
}

const quoteAuthors = [];
const authorImages = {};
const quotes = {};
for (const a of quotesData.authors) {
    if (!wantedAuthors.has(a.slug)) continue;
    const total = (a.quotes?.length ?? 0) + (a.books ?? []).reduce((n, b) => n + b.quotes.length, 0);
    if (total > 0) quoteAuthors.push(a.slug);
    if (a.image) authorImages[a.slug] = a.image;
    for (const b of a.books ?? []) {
        if (!wantedBooks.has(b.slug) || !b.quotes.length) continue;
        const seen = new Set();
        const byLikes = [...b.quotes].sort((x, y) => (y.likes ?? 0) - (x.likes ?? 0));
        // Card-sized quotes first; dedupe by text (Goodreads repeats some).
        const top = [];
        for (const q of byLikes) {
            const text = q.text.trim();
            if (seen.has(text) || text.length > 320) continue;
            seen.add(text);
            top.push({ id: q.id, text, likes: q.likes ?? 0 });
            if (top.length === 3) break;
        }
        quotes[b.slug] = {
            count: b.quotes.length,
            likes: b.quotes.reduce((n, q) => n + (q.likes ?? 0), 0),
            top,
        };
    }
}

writeFileSync(
    join(root, "src/data/sister.json"),
    JSON.stringify({ bios, quoteAuthors: quoteAuthors.sort(), authorImages, quotes }, null, 1) + "\n",
);
console.log(
    `bios ${Object.keys(bios).length}/${wantedAuthors.size}, quote authors ${quoteAuthors.length}, books with quotes ${Object.keys(quotes).length}/${wantedBooks.size}`,
);
