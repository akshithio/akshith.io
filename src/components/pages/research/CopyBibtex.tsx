"use client";

import { useState } from "react";

/* The BibTeX block on a paper page, with a copy button in its corner. */
export default function CopyBibtex({ bibtex }: { bibtex: string }) {
  const [copied, setCopied] = useState(false);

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
    <div className="relative">
      <pre className="m-0 overflow-x-auto rounded-[2px] border border-[color:var(--d-rule)] bg-[var(--color-code)] p-[12px] pr-[64px] font-mono text-[11px] leading-[17px] break-words whitespace-pre-wrap text-black">
        {bibtex}
      </pre>
      <button
        type="button"
        onClick={copy}
        className="text-link hover:text-ink absolute top-[8px] right-[10px] cursor-pointer border-0 bg-transparent p-0 text-[11px] leading-[17px] transition-colors"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
