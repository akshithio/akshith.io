import Eyes from "@/components/layout/Eyes";
import ScrambleText from "@/components/layout/ScrambleText";
import SocialIcons from "@/components/layout/SocialIcons";
import ThemeToggle from "@/components/layout/ThemeToggle";

const sections = [
  { href: "/writing", label: "Writing" },
  { href: "/research", label: "Research" },
  { href: "/products", label: "Products" },
  { href: "/teams", label: "Teams" },
];

/* The archive has no place in the section links; this bin is the way in.
   A lid with a handle, then the can with three slats. */
function Bin({ current }: { current?: string }) {
  return (
    <a
      href="/archive"
      aria-label="Archive"
      title="Archive"
      className={`group inline-flex transition-colors ${
        current === "/archive" ? "text-black" : "hover:text-link text-black"
      }`}
      aria-current={current === "/archive" ? "page" : undefined}
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-[12.6px] w-[12.6px] overflow-visible"
        aria-hidden="true"
      >
        {/* The can tilts a little from its bottom corner, and the lid swings
          open on a hinge at its left end. */}
        <g className="origin-[4.6px_13.5px] transition-transform duration-200 ease-out group-hover:-rotate-[8deg]">
          <g className="origin-[2.5px_4px] transition-transform duration-200 ease-out group-hover:-translate-y-[0.6px] group-hover:-rotate-[28deg]">
            <path d="M2.5 4h11M6 4V2.5h4V4" />
          </g>
          <path d="M3.8 4l.8 9.5h6.8l.8-9.5M6.5 6.5v4.5M8 6.5v4.5M9.5 6.5v4.5" />
        </g>
      </svg>
    </a>
  );
}

/* Every page but a blog post has the eye and the name at the top left and the section
   links at the top right. At the bottom, the profile icons sit on the left
   and the theme button and archive bin on the right. On phones the links
   stack at the bottom left and the icons move up to the top right, level
   with the name. The page wrapper is `relative`, so the absolute pieces
   line up with its edges. */
export default function SiteMenu({
  current,
  showNav = true,
  showLinks = showNav,
  showName = true,
  profiles = false,
  socials = profiles,
  mark,
  backHref,
  signature = false,
}: {
  current?: string;
  showNav?: boolean;
  /* The four section links, which research articles leave out. */
  showLinks?: boolean;
  /* Blog posts leave out the name so their own title comes first. */
  showName?: boolean;
  profiles?: boolean;
  /* Whether the profile icons show at the bottom right: the home page and
     the section pages, not notes. */
  socials?: boolean;
  mark?: React.ReactNode;
  /* Blog posts and research articles have a back arrow at the top right
     that leads here. */
  backHref?: string;
  /* Blog posts end with just the name, small and in serif. */
  signature?: boolean;
}) {
  return (
    <>
      {showName ? (
        <h1 className="narrow:mb-0 narrow:mt-[23.4px] order-0 col-start-2 row-start-1 m-0 mb-[16.2px] leading-[0] font-normal">
          <a
            href="/"
            className="inline-flex items-baseline gap-x-[7.2px] font-serif text-[21.6px] leading-[27px] text-black"
          >
            {/* As tall as the name's full height (top of the h to the bottom of
                the p), standing on the same baseline as "Akshith". */}
            {mark ?? (
              <Eyes className="h-[19.2px] w-auto translate-y-[2.5px] self-baseline" />
            )}
            {/* The name only scrambles on the home page. */}
            {profiles ? (
              <ScrambleText text="Akshith Garapati" />
            ) : (
              "Akshith Garapati"
            )}
          </a>
        </h1>
      ) : null}

      {showLinks ? (
        <nav className="font-display narrow:block absolute top-[23.4px] right-[25.2px] hidden pt-[5.4px] text-right">
          <ul className="m-0 flex list-none flex-col items-end gap-y-[3.6px] p-0 leading-[16.2px]">
            {sections.map(({ href, label }) => (
              <li key={href}>
                <a
                  href={href}
                  className={
                    href === current
                      ? "inline-block text-black"
                      : "text-link inline-block"
                  }
                  aria-current={href === current ? "page" : undefined}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {/* Phones: the icons go to the top right, level with the name. */}
      {showNav ? (
        <div
          className={`narrow:hidden absolute top-[21.6px] flex h-[27px] items-center gap-x-[18px] ${
            backHref ? "right-[45px]" : "right-[18px]"
          }`}
        >
          {socials ? <SocialIcons /> : null}
          <div className="flex items-center gap-x-[10.8px]">
            <ThemeToggle />
            <Bin current={current} />
          </div>
        </div>
      ) : null}

      {/* Wider screens: the theme button and bin at the bottom right. */}
      {showNav ? (
        <div className="narrow:flex absolute right-[25.2px] bottom-[27px] hidden h-[27px] items-center gap-x-[10.8px]">
          <ThemeToggle />
          <Bin current={current} />
        </div>
      ) : null}

      {backHref ? (
        <a
          href={backHref}
          aria-label="Go back"
          title="Go back"
          className="hover:text-link narrow:right-[25.2px] narrow:top-[24px] absolute top-[21.6px] right-[18px] inline-flex h-[27px] items-center text-black transition-colors"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[16.2px] w-[16.2px]"
            aria-hidden="true"
          >
            <path d="M5.5 2.5 2.5 5.5l3 3M2.5 5.5H10a4 4 0 0 1 0 8H5.5" />
          </svg>
        </a>
      ) : null}

      <footer className="narrow:mt-0 narrow:mb-[27px] narrow:w-auto order-3 col-start-2 row-start-3 mt-auto mb-[36px] w-auto pt-[21.6px] text-left">
        {signature ? (
          <p className="m-0 font-serif text-[14.4px] leading-[16.2px]">
            <a
              href="/"
              className="hover:text-link text-black transition-colors"
            >
              Akshith Garapati
            </a>
          </p>
        ) : null}

        {showLinks ? (
          <nav className="font-display narrow:hidden">
            <ul className="m-0 flex list-none flex-col items-start gap-y-[3.6px] p-0 leading-[16.2px]">
              {sections.map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    className={href === current ? "text-black" : "text-link"}
                    aria-current={href === current ? "page" : undefined}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {/* Wider screens: the profile icons at the bottom left. */}
        {socials && showNav ? (
          <div className="narrow:flex hidden h-[27px] items-center">
            <SocialIcons />
          </div>
        ) : null}
      </footer>
    </>
  );
}
