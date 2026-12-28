/* The hand-set rules that score a URL from its text alone, with the weights
   used in the released code. Domain lists and stored reputation are left
   out, since both need the archive's own data. */

export type Signal = { label: string; points: number };

const PHISHING =
  /\b(login|signin|account|verify|suspended|update|confirm|secure|password)\b/i;
const DOWNLOAD = /\b(download|exe|zip|rar|torrent|crack|keygen|apk)\b/i;
const API = /\b(api|json|xml|v[1-9]\/|\/media\/)\b/i;
const TRUSTED = new Set(["gov", "edu", "mil"]);
const SUSPICIOUS = new Set(
  "tk ml ga cf gq ru cn cc info biz xyz top".split(" "),
);

function count(text: string, pattern: RegExp) {
  return (text.match(pattern) ?? []).length;
}

/* Shannon entropy in bits per character. */
export function entropy(text: string) {
  if (text.length <= 1) return 0;
  const counts = new Map<string, number>();
  for (const c of text) counts.set(c, (counts.get(c) ?? 0) + 1);
  let bits = 0;
  counts.forEach((n) => {
    bits -= (n / text.length) * Math.log2(n / text.length);
  });
  return bits;
}

export function parseUrl(raw: string) {
  const url = raw.trim();
  const parts =
    /^(?:[a-z]+:)?\/\/([^/?#:]+)(?::\d+)?([^?#]*)(?:\?([^#]*))?/i.exec(
      url.includes("://") ? url : `//${url}`,
    );
  return {
    url,
    domain: (parts?.[1] ?? "").toLowerCase(),
    path: parts?.[2] ?? "",
    query: parts?.[3] ?? "",
  };
}

export function ruleScore(raw: string) {
  const { url, domain, path, query } = parseUrl(raw);
  const signals: Signal[] = [];
  if (!domain) return { signals, total: 0 };
  function add(label: string, points: number) {
    if (Math.abs(points) >= 0.005) signals.push({ label, points });
  }

  const text = `${path}?${query}`;
  const depth = count(path, /\//g);
  const hyphens = count(path, /-/g);
  const digits = count(domain, /\d/g);
  const tld = domain.split(".").at(-1) ?? "";
  const domainEntropy = entropy(domain);
  const pathEntropy = entropy(path);

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) add("bare IP address", -2.5);
  if (TRUSTED.has(tld)) add(`trusted ending .${tld}`, 1.2);
  if (SUSPICIOUS.has(tld)) add(`suspicious ending .${tld}`, -0.8);
  if (PHISHING.test(text)) add("phishing word", -3);
  if (DOWNLOAD.test(text)) add("download word", -1);
  if (API.test(text)) add("API or media file", -0.7);
  if (/\b(bit\.ly|tinyurl|goo\.gl|t\.co|short\.link|ow\.ly)\b/.test(domain))
    add("link shortener", -0.5);

  const numeric = digits / domain.length > 0.4;
  const hyphenated = count(domain, /-/g) > 2;
  if (numeric) add("domain is mostly digits", -0.8);
  if (hyphenated) add("domain full of hyphens", -0.5);
  if (depth > 10 && hyphens > 10) add("keywords stuffed in path", -1.5);
  if (!url.includes("://")) add("no scheme", -0.3);
  if (url.length <= 15) add("very short URL", -0.5);
  if (url.length > 1024) add("very long URL", -0.5);
  if (count(query, /&/g) > 9) add("too many parameters", -0.6);
  if (count(path, /[^\w\s/.-]/g) > 3) add("odd characters in path", -0.7);
  if (count(url, /%/g) > 5) add("heavy encoding", -0.6);
  if (/\/(user|profile|c|channel|u)\//.test(path)) add("user page", -0.4);

  const readable = domainEntropy < 3.3 && !numeric && !hyphenated;
  const article =
    /\/[a-z0-9-]+-\d{4,}\/?/.test(path) ||
    /\/20\d{2}\/\d{1,2}\//.test(path) ||
    (hyphens >= 2 && path.length > 15);
  if (readable) add("readable domain", 0.25);
  if (readable && article)
    add("article path", 0.6 + (Math.min(Math.max(depth, 2), 6) - 2) * 0.1);
  if (depth > 10) add("very deep path", -1);
  add("random-looking domain", -Math.max(0, (domainEntropy - 3.5) * 0.6));
  add("random-looking path", -Math.max(0, (pathEntropy - 4.2) * 0.5));
  const vowels = count(domain, /[aeiou]/g);
  const consonants = count(domain, /[bcdfghjklmnpqrstvwxyz]/g);
  add(
    "vowels in domain",
    Math.min((vowels / Math.max(consonants, 1)) * 0.25, 0.25),
  );

  return { signals, total: signals.reduce((sum, s) => sum + s.points, 0) };
}
