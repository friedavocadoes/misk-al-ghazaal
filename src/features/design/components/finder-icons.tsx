/** Line icons for scent finder answers. 24px grid, 1.5 stroke, currentColor. */
const P = (d: React.ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="28"
    height="28"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {d}
  </svg>
);
const bottle = (
  <>
    <path d="M10 3h4v3h-4z" />
    <path d="M9 6h6l1.5 2.5V19a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8.5z" />
    <path d="M8 12h8" />
  </>
);
const house = (
  <>
    <path d="M3.5 11 12 4l8.5 7" />
    <path d="M5.5 9.5V20h13V9.5" />
    <path d="M10 20v-5h4v5" />
  </>
);
const burner = (
  <>
    <path d="M7 13h10l-1.5 4h-7z" />
    <path d="M9 17v3h6v-3" />
    <path d="M7.5 20.5h9" />
    <path d="M10 10c-1-1.5 1-2.5 0-4.5M14 10c-1-1.5 1-2.5 0-4.5" />
  </>
);

export const FINDER_ICONS: Record<string, Record<string, React.ReactNode>> = {
  use: {
    skin: P(bottle),
    home: P(house),
    both: P(
      <>
        <path d="M5 5h2.5v2H5zM4 7h4.5l1 1.8V16a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16V8.8z" />
        <path d="M12 12l4.5-4 4.5 4" />
        <path d="M13.5 11v8.5h6V11" />
      </>,
    ),
  },
  who: {
    women: P(
      <>
        <circle cx="12" cy="9" r="5" />
        <path d="M12 14v7M9 18h6" />
      </>,
    ),
    men: P(
      <>
        <circle cx="10" cy="14" r="5" />
        <path d="M13.5 10.5 20 4M15 4h5v5" />
      </>,
    ),
    unisex: P(
      <>
        <circle cx="8.5" cy="8" r="3" />
        <circle cx="15.5" cy="8" r="3" />
        <path d="M3 20c0-3 2.5-5.5 5.5-5.5S14 17 14 20M10 20c0-3 2.5-5.5 5.5-5.5S21 17 21 20" />
      </>,
    ),
  },
  mood: {
    warm: P(
      <path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.5 2.6-5.3 3.6-8.8 1.9 1.4 2.5 3.4 2.4 5 1-.7 1.7-1.9 1.8-3.2 2.3 2 3.2 4.5 3.2 7 0 3.5-2.5 6.2-4.5 6.2z" />,
    ),
    floral: P(
      <>
        <circle cx="12" cy="9" r="2" />
        <path d="M12 7c0-3 3-3 3-1s-1 3-3 3M12 7c0-3-3-3-3-1s1 3 3 3M14 9c3 0 3 3 1 3s-3-1-3-3M10 9c-3 0-3 3-1 3s3-1 3-3" />
        <path d="M12 11v10M12 17c-2.5 0-4-1.5-4-3.5 2.5 0 4 1.5 4 3.5zM12 18.5c2.5 0 4-1.5 4-3.5-2.5 0-4 1.5-4 3.5z" />
      </>,
    ),
    fresh: P(
      <>
        <path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15z" />
        <path d="M5 19 13 11" />
      </>,
    ),
    any: P(
      <>
        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
        <path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" />
      </>,
    ),
  },
  kind: {
    bakhoor: P(burner),
    dukhoon: P(
      <>
        <path d="M6 20h12" />
        <path d="M8 20c0-2 1.8-3 4-3s4 1 4 3" />
        <path d="M9 14c-1.5-2 1.5-3 0-5.5M12 13c-1.5-2.5 2-4 0-8M15 14c-1.5-2 1.5-3 0-5.5" />
      </>,
    ),
    any: P(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
        <path d="M12 17h.01" />
      </>,
    ),
  },
  budget: {
    "under-100": P(<ellipse cx="12" cy="16" rx="6" ry="2.5" />),
    "100-150": P(
      <>
        <ellipse cx="12" cy="16" rx="6" ry="2.5" />
        <path d="M6 16v-3c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v3M6 13c0-1.4 2.7-2.5 6-2.5s6 1.1 6 2.5" />
      </>,
    ),
    "over-150": P(
      <>
        <ellipse cx="12" cy="17" rx="6" ry="2.5" />
        <path d="M6 17v-3c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v3M6 14v-3c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v3M6 11c0-1.4 2.7-2.5 6-2.5s6 1.1 6 2.5" />
      </>,
    ),
    any: P(
      <path d="M7 9.5c-2.5 0-4 1.2-4 2.5s1.5 2.5 4 2.5c3.5 0 6.5-5 10-5 2.5 0 4 1.2 4 2.5s-1.5 2.5-4 2.5c-3.5 0-6.5-5-10-5z" />,
    ),
  },
};
export const INTRO_ICONS = [P(bottle), P(burner), P(house)];
