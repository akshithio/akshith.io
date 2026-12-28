import Arva, {
  arvaReferences,
} from "@/components/pages/research/articles/Arva";
import PreCrawl, {
  preCrawlReferences,
} from "@/components/pages/research/articles/PreCrawl";
import PaperLayout from "@/components/pages/research/PaperLayout";
import { papers } from "@/components/pages/research/papers";
import { notFound } from "next/navigation";

/* Each paper's article and reference list, by slug. */
const articles: Record<
  string,
  { Body: () => React.ReactNode; references: React.ReactNode[] }
> = {
  arva: { Body: Arva, references: arvaReferences },
  "pre-crawl-prioritization": {
    Body: PreCrawl,
    references: preCrawlReferences,
  },
};

export function generateStaticParams() {
  return papers.map((paper) => ({ slug: paper.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const paper = papers.find((p) => p.slug === slug);
  if (!paper) return {};
  return {
    title: `${paper.title} · Akshith Garapati`,
    description: paper.summary,
    openGraph: {
      title: paper.title,
      description: paper.summary,
      url: `https://akshith.io/research/${paper.slug}`,
      siteName: "Akshith Garapati",
      type: "article",
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const paper = papers.find((p) => p.slug === slug);
  const article = articles[slug];
  if (!paper || !article) notFound();
  const { Body, references } = article;
  return (
    <PaperLayout paper={paper} references={references}>
      <Body />
    </PaperLayout>
  );
}
