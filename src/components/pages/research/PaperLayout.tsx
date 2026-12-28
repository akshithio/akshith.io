import "katex/dist/katex.min.css";

import IconLink from "@/components/layout/IconLink";
import SiteMenu from "@/components/layout/SiteMenu";
import type { Paper } from "@/components/pages/research/papers";
import CiteButton from "@/components/pages/sections/CiteButton";
import CopyBibtex from "@/components/pages/research/CopyBibtex";
import katex from "katex";

/* The pieces below are placed straight onto the Distill grid of the page
   (see `.distill` in globals.css): text in the text column, notes in the
   gutter to the right, figures across the whole page. */

const RULE = "border-[color:var(--d-rule)]";

/* A paragraph, with an optional note in the gutter beside it (under it on
   phones). */
export function P({
  children,
  note,
}: {
  children: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <>
      <p className="text-ink m-0 mb-[16px] text-[16px] leading-[26.5px]">
        {children}
      </p>
      {note ? (
        <aside className="l-gutter text-muted mb-[16px] pt-[4px] text-[12px] leading-[18px]">
          {note}
        </aside>
      ) : null}
    </>
  );
}

export function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2
      className={`m-0 mt-[30px] mb-[20px] scroll-mt-[24px] border-b pb-[13px] font-serif text-[24px] leading-[29px] font-normal text-black ${RULE}`}
    >
      {children}
    </h2>
  );
}

export function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="text-ink m-0 mb-[16px] list-disc pl-[24px] text-[16px] leading-[26.5px]">
      {items.map((item, i) => (
        <li key={i} className="mb-[7px]">
          {item}
        </li>
      ))}
    </ul>
  );
}

/* Display math, centered in the text column. */
export function Equation({ tex }: { tex: string }) {
  const html = katex.renderToString(tex, {
    displayMode: true,
    throwOnError: false,
  });
  return (
    <div
      className="mb-[16px] overflow-x-auto text-[16px] text-black"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/* Inline math. */
export function M({ tex }: { tex: string }) {
  const html = katex.renderToString(tex, { throwOnError: false });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/* An inline citation, numbered like the reference it points to. */
export function Ref({ n }: { n: number }) {
  return (
    <a
      href={`#ref-${n}`}
      className="text-link no-underline hover:underline"
      aria-label={`Reference ${n}`}
    >
      [{n}]
    </a>
  );
}

/* A figure across the whole page, captioned under it at text width. */
export function Figure({
  children,
  caption,
  width = "page",
}: {
  children: React.ReactNode;
  caption: React.ReactNode;
  width?: "page" | "middle" | "text";
}) {
  return (
    <figure
      className={`m-0 mt-[14px] mb-[30px] ${
        width === "page" ? "l-page" : width === "middle" ? "l-middle" : ""
      }`}
    >
      {children}
      <figcaption className="text-muted mx-auto mt-[15px] max-w-[608px] text-center text-[12px] leading-[18px] text-balance">
        {caption}
      </figcaption>
    </figure>
  );
}

function AppendixLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="l-label m-0 mb-[8px] font-serif text-[16.2px] leading-[22px] font-normal text-black">
      {children}
    </h3>
  );
}

/* "Garapati, Ranjan, Saraswat and Inouye" for the plain citation line. */
function surnames(paper: Paper) {
  const last = paper.byline.map((a) => a.name.split(" ").at(-1));
  return last.length > 1
    ? `${last.slice(0, -1).join(", ")} and ${last.at(-1)}`
    : (last[0] ?? "");
}

/* A paper's own page, laid out like a Distill article: title and summary in
   the text column, a byline of authors, date and links between two rules,
   the body with notes in the right gutter and figures across the page, and
   the references and citation in an appendix after a rule. The whole page
   is centered. */
export default function PaperLayout({
  paper,
  references,
  children,
}: {
  paper: Paper;
  references: React.ReactNode[];
  children: React.ReactNode;
}) {
  const affiliations = [...new Set(paper.byline.map((a) => a.affiliation))];
  return (
    <div className="paper-page narrow:pt-0 relative flex min-h-svh flex-col pt-[21.6px]">
      <SiteMenu signature showLinks={false} backHref="/research" />

      <article className="distill order-2 content-start">
        <h1 className="narrow:text-[42px] m-0 mt-[42px] mb-[10px] font-serif text-[30px] leading-[1.1] font-normal tracking-[-0.01em] text-black">
          {paper.title}
        </h1>
        <p className="text-ink m-0 mb-[24px] text-[16px] leading-[26.5px] font-light">
          {paper.summary}
        </p>

        {/* Authors in one line with numbered affiliations under them, the
            way a paper's own title block reads, then the venue and links. */}
        <div className={`mb-[28px] border-b pb-[21px] ${RULE}`}>
          <p className="m-0 text-[14.5px] leading-[23px] text-black">
            {paper.byline.map((author, i) => (
              <span key={author.name}>
                {i > 0 ? (i === paper.byline.length - 1 ? " and " : ", ") : ""}
                {author.name}
                <sup className="text-muted ml-[1px] text-[10px]">
                  {affiliations.indexOf(author.affiliation) + 1}
                </sup>
              </span>
            ))}
          </p>
          <p className="text-muted m-0 mt-[2px] text-[13px] leading-[21px]">
            {affiliations.map((place, i) => (
              <span key={place} className="mr-[14px] inline-block">
                <sup className="mr-[1px] text-[9px]">{i + 1}</sup>
                {place}
              </span>
            ))}
          </p>
          <p className="m-0 mt-[12px] flex flex-wrap items-center gap-x-[14px] gap-y-[6px] text-[13px] leading-[21px]">
            <span className="text-ink">
              {paper.venue}
              {/* The date only when the venue doesn't already say it. */}
              {paper.venue.includes(paper.published)
                ? null
                : `, ${paper.published}`}
            </span>
            <span className="inline-flex items-center gap-x-[10.8px]">
              <CiteButton bibtex={paper.bibtex} title={paper.title} />
              {paper.arxiv ? (
                <IconLink href={paper.arxiv} icon="link" label="arXiv" />
              ) : null}
              <IconLink href={paper.code} icon="code" label="Code" />
              {paper.data ? (
                <IconLink href={paper.data} icon="data" label="Data" />
              ) : null}
              {paper.video ? (
                <IconLink href={paper.video} icon="video" label="Video" />
              ) : null}
            </span>
          </p>
        </div>

        {children}

        <section
          className={`l-screen distill mt-[52px] border-t pt-[38px] pb-[44px] text-[13px] leading-[21px] ${RULE}`}
        >
          <AppendixLabel>References</AppendixLabel>
          <ol className="text-muted m-0 mb-[32px] list-decimal pl-[18px]">
            {references.map((reference, i) => (
              <li
                key={i}
                id={`ref-${i + 1}`}
                className="mb-[6px] scroll-mt-[24px]"
              >
                {reference}
              </li>
            ))}
          </ol>

          <AppendixLabel>Citation</AppendixLabel>
          <div className="text-muted">
            <p className="m-0 mb-[8px]">
              For attribution in academic contexts, please cite this work as
            </p>
            <p className="m-0 mb-[16px] text-black">
              {surnames(paper)}, &ldquo;{paper.title}&rdquo;, {paper.venue}.
            </p>
            <p className="m-0 mb-[8px]">BibTeX citation</p>
            <CopyBibtex bibtex={paper.bibtex} />
          </div>
        </section>
      </article>
    </div>
  );
}
