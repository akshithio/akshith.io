import IconLink from "@/components/layout/IconLink";
import SiteMenu from "@/components/layout/SiteMenu";
import LocationStatus from "@/components/pages/root/LocationStatus";
import PhotoFan from "@/components/pages/root/PhotoFan";
import { PURDUE } from "@/components/pages/root/fanPhotos";
import type { ReactNode } from "react";

/* The home page. `piece` is an optional moving background that fills the
   whole window behind the text, fading out at the edges so it has no hard
   border; `mark` replaces the eye beside the name. */
export default function HomeLayout({
  piece,
  mark,
}: {
  piece?: ReactNode;
  mark?: ReactNode;
}) {
  return (
    <div className="narrow:grid narrow:min-h-screen narrow:max-w-none narrow:grid-cols-[25.2px_450px_1fr] narrow:grid-rows-[auto_1fr_auto] narrow:items-start narrow:p-0 relative mx-auto flex min-h-svh max-w-[576px] flex-col px-[18px] pt-[21.6px]">
      {piece ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)] opacity-[var(--art-opacity)]"
        >
          {piece}
        </div>
      ) : null}

      <SiteMenu profiles mark={mark} />

      <div className="narrow:col-start-2 narrow:order-none narrow:row-start-2 narrow:mt-[10.8px] narrow:pb-[2em] order-2 mt-0 pb-[1em]">
        <p className="text-ink leading-[16.2px]">
          I study computer science at{" "}
          <PhotoFan photos={PURDUE}>Purdue</PhotoFan> and spend most of my time
          tinkering with web & machine intelligence systems. In the past I:
        </p>

        <ul className="text-ink my-[1em] list-disc pl-9 leading-[16.2px]">
          <li className="mb-[0.7em]">
            was an early engineer at an enterprise-software startup called{" "}
            <a
              href="https://dimension.dev"
              target="_blank"
              className="text-link underline"
            >
              Dimension
            </a>
            , which is now a part of{" "}
            <a
              href="https://granola.ai"
              target="_blank"
              className="text-link underline"
            >
              Granola
            </a>
            .
          </li>
          <li className="mb-[0.7em]">
            built machine learning pipelines for use at MIT{" "}
            <span className="whitespace-nowrap">
              OCW{" "}
              <IconLink
                href="https://blog.coursetexts.org/automating-copyright-compliance-for-open-courseware"
                icon="link"
                label="Blog post"
              />
            </span>
          </li>
          <li className="mb-[0.7em]">
            organized one of my city's first high school hackathons with ~85
            in-person attendees
          </li>
          <li className="mb-[0.7em]">
            researched new crawling infrastructure for the Internet Archive's
            Wayback{" "}
            <span className="whitespace-nowrap">
              Machine{" "}
              <IconLink
                href="https://scholar.google.com/citations?view_op=view_citation&hl=en&user=bW3Pn9EAAAAJ&citation_for_view=bW3Pn9EAAAAJ:u5HHmVD_uO8C"
                icon="link"
                label="Paper"
              />{" "}
              <IconLink
                href="https://github.com/internetarchive/wbm_seed_stream"
                icon="code"
                label="Code"
              />
              .
            </span>
          </li>
        </ul>

        <p className="text-ink mt-[1em] leading-[16.2px]">
          I'm currently interested in mechanistic interpretability, performant
          systems, and representation learning.
        </p>

        <p className="text-ink mt-[1em] leading-[16.2px] empty:hidden">
          <LocationStatus />
        </p>
      </div>
    </div>
  );
}
