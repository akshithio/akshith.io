import IconLink from "@/components/layout/IconLink";
import SiteMenu from "@/components/layout/SiteMenu";
import CiteButton from "@/components/pages/sections/CiteButton";
import Cobwebs from "@/components/pages/sections/Cobwebs";
import { papers } from "@/components/pages/research/papers";
import { getNotes } from "@/notes";

export type Section = "writing" | "research" | "products" | "teams" | "archive";

export const sectionTitles: Record<Section, string> = {
  writing: "Writing",
  research: "Research",
  products: "Products",
  teams: "Teams",
  archive: "Archive",
};

const intros: Record<Section, string> = {
  writing: "Notes on things I've built, and what I learned building them.",
  research: "Papers I've written, each with its code and data.",
  products: "Apps and extensions I built for myself that anyone can use.",
  teams:
    "Building's more fun when done together! These are some of the teams I've worked with and what I did there:",
  archive: "Archived.",
};

export function sectionMetadata(section: Section) {
  const title = `${sectionTitles[section]} · Akshith Garapati`;
  const description = `${sectionTitles[section]} - Akshith Garapati`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://akshith.io/${section}`,
      siteName: "Akshith Garapati",
    },
  };
}

const products = [
  {
    name: "Highlighter",
    href: "https://chromewebstore.google.com/detail/highlighter/neobohpenkmnoineeboebhbgfhccbhkk",
    kind: "Chrome extension",
    description: "Highlight things on the web.",
  },
  {
    name: "MacID",
    href: "https://macid.akshith.io",
    kind: "Mac app",
    description: "Use Face ID on the Mac.",
  },
];

/* Work done with other people, where I was one of several contributors. */
const teams = [
  {
    sites: [
      { name: "Boilerexams", href: "https://boilerexams.com" },
      { name: "BoilerClasses", href: "https://boilerclasses.com" },
    ],
    years: "2025 to now",
    role: "Lead Frontend",
    description:
      "Purdue's exam practice platform and a student-built catalog of 13,000+ Purdue courses, each used by 10,000+ students.",
  },
  {
    sites: [{ name: "Coursetexts", href: "https://coursetexts.org" }],
    years: "2025 to 2026",
    role: "Core Contributor",
    description: (
      <>
        Machine learning tools that clear the images in lecture slides for
        copyright, so MIT OpenCourseWare can publish more courses.{" "}
        <IconLink
          href="https://blog.coursetexts.org/automating-copyright-compliance-for-open-courseware"
          icon="link"
          label="Write-up"
        />
      </>
    ),
  },
  {
    sites: [{ name: "Internet Archive", href: "https://archive.org" }],
    years: "Summer 2025",
    role: "Research Intern",
    description:
      "I built ML systems to improve web crawling infrastructure, supported by Google Summer of Code.",
  },
  {
    sites: [{ name: "Dimension", href: "https://dimension.dev" }],
    years: "2022",
    role: "Early Engineer",
    description: (
      <>
        I was the first frontend hire at this enterprise-software startup,
        backed by founders of GitHub and Netlify and now part of{" "}
        <a
          href="https://granola.ai"
          target="_blank"
          className="text-link underline"
        >
          Granola
        </a>
        .
      </>
    ),
  },
];

/* Finished things that no longer belong on the other pages. */
const archive = [
  {
    name: "ecelabs.io",
    href: "https://ecelabs.io",
    when: "2025 to 2026",
    role: "Developer TA",
    description:
      "The online lab for Purdue's digital systems course, where students test their circuit designs on a shared fleet of 39 real FPGA boards from anywhere.",
  },
  {
    name: "Oakridge Hackfest",
    href: undefined,
    when: "High school",
    role: "Organizer",
    description:
      "One of my city's first high school hackathons, with about 85 people in person.",
  },
];

function shortDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/* Research is an index. One row of it: the when or what in a narrow grey column on the left,
   the title in the serif on the right with an optional note beside it, and
   an optional sentence under it. */
function Row({
  side,
  title,
  href,
  external = true,
  note,
  children,
}: {
  side: React.ReactNode;
  title: string;
  href?: string;
  external?: boolean;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[99px_1fr] gap-x-[14.4px] border-t border-[#e6e6e6] py-[16.2px] first:border-t-0 first:pt-0">
      <p className="text-muted m-0 pt-[1.8px] text-[11.7px] leading-[16.2px] whitespace-nowrap tabular-nums">
        {side}
      </p>
      <div className="min-w-0">
        <p className="m-0 leading-[18px]">
          {href ? (
            <a
              href={href}
              target={external ? "_blank" : undefined}
              className="hover:text-link font-serif text-[15.3px] text-black underline decoration-[#c8c8c8] underline-offset-[3px] transition-colors hover:decoration-current"
            >
              {title}
            </a>
          ) : (
            <span className="font-serif text-[15.3px] text-black">{title}</span>
          )}
          {note ? (
            <span className="text-muted text-[12.6px]">&ensp;{note}</span>
          ) : null}
        </p>
        {children ? (
          <p className="text-ink m-0 mt-[3.6px] leading-[16.2px]">{children}</p>
        ) : null}
      </div>
    </div>
  );
}

/* Writing reads like a table of contents: numbered titles in the serif,
   dotted out to the date on the right. */
function Contents({
  notes,
}: {
  notes: { slug: string; title: string; date: string }[];
}) {
  return (
    <ol className="m-0 list-none p-0">
      {notes.map((note, i) => (
        <li
          key={note.slug}
          className="flex items-baseline gap-x-[9px] py-[7.2px] first:pt-0"
        >
          <span className="text-muted w-[18px] shrink-0 text-[11.7px] tabular-nums">
            {String(notes.length - i).padStart(2, "0")}
          </span>
          <a
            href={`/notes/${note.slug}`}
            className="hover:text-link font-serif text-[18px] leading-[22px] text-black transition-colors"
          >
            {note.title}
          </a>
          <span
            aria-hidden="true"
            className="min-w-[18px] flex-1 translate-y-[-3px] border-b border-dotted border-[#c4c4c4]"
          />
          <span className="text-muted shrink-0 text-[11.7px] tabular-nums">
            {shortDate(note.date)}
          </span>
        </li>
      ))}
    </ol>
  );
}

/* Teams run down a timeline, newest first: a thin line with a dot for each
   team, filled for the ones I am still on. */
function Timeline({ items }: { items: typeof teams }) {
  return (
    <ol className="relative m-0 ml-[3.6px] list-none border-l border-[#dcdcdc] p-0">
      {items.map((team) => {
        const current = team.years.endsWith("now");
        return (
          <li
            key={team.years}
            className="relative pb-[25.2px] pl-[18px] last:pb-0"
          >
            <span
              aria-hidden="true"
              className={`absolute top-[5px] -left-[4.5px] h-[8px] w-[8px] rounded-full border ${
                current ? "border-black bg-black" : "border-[#9a9a9a] bg-white"
              }`}
            />
            <div className="flex items-baseline justify-between gap-x-[14.4px] leading-[18px]">
              <p className="m-0 font-serif text-[15.3px] text-black">
                {team.sites.map((site, i) => (
                  <span key={site.name}>
                    {i > 0 ? " & " : ""}
                    <a
                      href={site.href}
                      target="_blank"
                      className="hover:text-link text-black underline decoration-[#c8c8c8] underline-offset-[3px] transition-colors hover:decoration-current"
                    >
                      {site.name}
                    </a>
                  </span>
                ))}
              </p>
              <p className="text-muted m-0 shrink-0 text-[11.7px] tabular-nums">
                {team.years}
              </p>
            </div>
            <p className="text-muted m-0 mt-[5.4px] leading-[16.2px]">
              {team.role}
            </p>
            <p className="text-ink m-0 mt-[5.4px] leading-[16.2px]">
              {team.description}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/* Products sit side by side as tiles, each one a link as a whole. */
function Tiles({ items }: { items: typeof products }) {
  return (
    <div className="grid grid-cols-2 gap-[10.8px]">
      {items.map((item) => (
        <a
          key={item.name}
          href={item.href}
          target="_blank"
          className="wiggle-card group relative block rounded-[3px] border border-[#e3e3e3] p-[12.6px] pb-[14.4px] transition-colors hover:border-[#b9b9b9]"
        >
          <span className="text-muted block text-[11.7px] leading-[16.2px]">
            {item.kind}
          </span>
          <span className="group-hover:text-link mt-[16.2px] block font-serif text-[19.8px] leading-[23.4px] text-black transition-colors">
            {item.name}
          </span>
          <span className="text-ink mt-[3.6px] block leading-[16.2px]">
            {item.description}
          </span>
          <span
            aria-hidden="true"
            className="text-muted group-hover:text-link absolute top-[10.8px] right-[12.6px] text-[12.6px] transition-colors"
          >
            &#8599;
          </span>
        </a>
      ))}
    </div>
  );
}

/* The archive is a drawer of old index cards in typewriter type, each one
   sitting a little crooked. */
function Cards({ items }: { items: typeof archive }) {
  return (
    <div className="flex flex-col gap-[14.4px]">
      {items.map((item, i) => (
        <div
          key={item.name}
          className="wiggle-card border border-dashed border-[#cfc8bb] bg-[#fbfaf6] px-[14.4px] py-[12.6px] font-mono text-[12px] leading-[16.2px]"
          style={
            {
              "--tilt": i % 2 === 0 ? "-0.6deg" : "0.5deg",
            } as React.CSSProperties
          }
        >
          <div className="flex justify-between gap-x-[14.4px] text-[#9a9284]">
            <span>No. {String(i + 1).padStart(3, "0")}</span>
            <span>{item.when}</span>
          </div>
          <div className="mt-[7.2px] text-black">
            {item.href ? (
              <a
                href={item.href}
                target="_blank"
                className="hover:text-link underline decoration-[#c8c0b2] underline-offset-[3px]"
              >
                {item.name}
              </a>
            ) : (
              item.name
            )}
            <span className="text-[#9a9284]"> / {item.role}</span>
          </div>
          <p className="m-0 mt-[3.6px] text-[#555]">{item.description}</p>
        </div>
      ))}
    </div>
  );
}

export default async function SectionPage({ section }: { section: Section }) {
  const notes = section === "writing" ? await getNotes() : [];

  return (
    <div className="narrow:grid narrow:min-h-screen narrow:max-w-none narrow:grid-cols-[25.2px_450px_1fr] narrow:grid-rows-[auto_1fr_auto] narrow:items-start narrow:p-0 relative mx-auto flex min-h-svh max-w-[576px] flex-col px-[18px] pt-[21.6px]">
      <SiteMenu current={`/${section}`} socials />

      {section === "archive" ? <Cobwebs /> : null}

      <div className="narrow:col-start-2 narrow:order-none narrow:row-start-2 narrow:mt-[21.6px] narrow:pb-[2em] order-2 mt-[14.4px] pb-[1em]">
        <p className="text-ink m-0 mb-[21.6px] leading-[16.2px]">
          {intros[section]}
        </p>

        {section === "research"
          ? papers.map((paper) => (
              <Row
                key={paper.slug}
                side={paper.venue}
                title={paper.title}
                href={`/research/${paper.slug}`}
                external={false}
                note={
                  /* Cite always comes first, then the outside links. */
                  <span className="ml-[7.2px] inline-flex items-center gap-x-[9px] align-[-1px]">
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
                }
              >
                <span className="text-muted mt-[5.4px] block">
                  {paper.authors.map((name, i) => (
                    <span key={name}>
                      {i > 0
                        ? i === paper.authors.length - 1
                          ? " and "
                          : ", "
                        : ""}
                      <span
                        className={
                          i === paper.me ? "font-semibold text-black" : ""
                        }
                      >
                        {name}
                      </span>
                    </span>
                  ))}
                </span>
              </Row>
            ))
          : null}

        {section === "products" ? <Tiles items={products} /> : null}

        {section === "teams" ? <Timeline items={teams} /> : null}

        {section === "archive" ? <Cards items={archive} /> : null}

        {section === "writing" ? (
          notes.length === 0 ? (
            <p className="text-ink m-0 leading-[16.2px]">Nothing here yet.</p>
          ) : (
            <Contents notes={notes} />
          )
        ) : null}
      </div>
    </div>
  );
}
