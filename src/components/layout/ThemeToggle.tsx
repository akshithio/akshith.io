"use client";

/* Switches between light and dark. The site is light until it is
   pressed; a press saves the choice in localStorage, and a script in the page
   head applies it before the first paint on later visits. */
export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Storage can be blocked; the switch still holds for this visit.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch light and dark"
      title="Switch light and dark"
      className="hover:text-link inline-flex cursor-pointer border-0 bg-transparent p-0 text-black transition-colors"
    >
      {/* A circle with one half filled. */}
      <svg
        viewBox="0 0 16 16"
        className="h-[12.6px] w-[12.6px]"
        aria-hidden="true"
      >
        <circle
          cx="8"
          cy="8"
          r="5.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path d="M8 2.4a5.6 5.6 0 0 1 0 11.2Z" fill="currentColor" />
      </svg>
    </button>
  );
}
