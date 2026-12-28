"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* A rainbow quote icon that opens a small dialog with the paper's BibTeX, which can
   be copied from there. Escape, the close button or a click outside the box
   closes it. */
export default function CiteButton({
  bibtex,
  title,
}: {
  bibtex: string;
  title: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const rainbow = `cite-${useId().replace(/:/g, "")}`;
  /* The button sits inside a paragraph, which can't hold the dialog's
     blocks, so the dialog is rendered into the body once the page is up. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Cite"
        title="Cite"
        className="inline-block cursor-pointer border-0 bg-transparent p-0 align-[-1px] transition-opacity hover:opacity-70"
      >
        {/* Two closing quote marks, the usual sign for a citation, filled
            with a rainbow so it stands apart from the plain link icons. */}
        <svg
          viewBox="0 0 16 16"
          className="h-[10.8px] w-[10.8px]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={rainbow} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e5484d" />
              <stop offset="0.25" stopColor="#f5a524" />
              <stop offset="0.5" stopColor="#30a46c" />
              <stop offset="0.75" stopColor="#0091ff" />
              <stop offset="1" stopColor="#8e4ec6" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${rainbow})`}
            d="M1.5 3.5h5v5c0 2.6-1.5 4.3-4 5l-.6-1.3c1.4-.6 2.1-1.6 2.2-3.2H1.5Zm8 0h5v5c0 2.6-1.5 4.3-4 5l-.6-1.3c1.4-.6 2.1-1.6 2.2-3.2H9.5Z"
          />
        </svg>
      </button>

      {mounted
        ? createPortal(
            <dialog
              ref={dialog}
              aria-label={`Cite ${title}`}
              onClick={(e) => {
                if (e.target === dialog.current) dialog.current?.close();
              }}
              className="text-ink m-auto w-[min(560px,calc(100vw-36px))] rounded-[3px] border border-[#dcdcdc] bg-white p-0 font-sans text-[12.6px] leading-[16.2px] backdrop:bg-black/20"
            >
              <div className="p-[18px]">
                <div className="flex items-baseline justify-between gap-x-[14.4px]">
                  <p className="m-0 font-serif text-[16.2px] leading-[19.8px] text-black">
                    Cite
                  </p>
                  <button
                    type="button"
                    onClick={() => dialog.current?.close()}
                    aria-label="Close"
                    className="text-muted hover:text-ink cursor-pointer border-0 bg-transparent p-0 text-[18px] leading-none"
                  >
                    &times;
                  </button>
                </div>
                <pre className="m-0 mt-[12.6px] rounded-[2px] bg-[#f6f6f4] p-[12.6px] font-mono text-[11.7px] leading-[16.2px] break-words whitespace-pre-wrap text-[#333]">
                  {bibtex}
                </pre>
                <div className="mt-[12.6px] flex justify-end">
                  <button
                    type="button"
                    onClick={copy}
                    className="text-link hover:text-ink cursor-pointer border-0 bg-transparent p-0 transition-colors"
                  >
                    {copied ? "Copied" : "Copy BibTeX"}
                  </button>
                </div>
              </div>
            </dialog>,
            document.body,
          )
        : null}
    </>
  );
}
