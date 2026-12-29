import React from "react";

// Small inline SVG icon set (one stroke style everywhere). Decorative by default.
const Svg = ({ children, className = "size-5", ...rest }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
    {...rest}
  >
    {children}
  </svg>
);

export const ChevronLeft = (p) => (
  <Svg {...p}>
    <path d="m15 18-6-6 6-6" />
  </Svg>
);

export const ChevronRight = (p) => (
  <Svg {...p}>
    <path d="m9 18 6-6-6-6" />
  </Svg>
);

export const Play = (p) => (
  <Svg {...p}>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
  </Svg>
);

export const Pause = (p) => (
  <Svg {...p}>
    <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
    <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
  </Svg>
);

export const Send = (p) => (
  <Svg {...p}>
    <path d="M22 2 11 13" />
    <path d="M22 2 15 22l-4-9-9-4z" />
  </Svg>
);

export const Sparkles = (p) => (
  <Svg {...p}>
    <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
    <path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z" />
  </Svg>
);

export const BookOpen = (p) => (
  <Svg {...p}>
    <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
    <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
  </Svg>
);

export const ListWords = (p) => (
  <Svg {...p}>
    <path d="M8 6h13M8 12h13M8 18h13" />
    <path d="M3 6h.01M3 12h.01M3 18h.01" />
  </Svg>
);

export const Lamp = (p) => (
  <Svg {...p}>
    <path d="M12 2c1.5 2 3 3.5 3 5.5a3 3 0 0 1-6 0C9 5.5 10.5 4 12 2z" />
    <path d="M4 14h16l-2 4H6z" />
    <path d="M9 18v3h6v-3" />
  </Svg>
);

export const Spinner = ({ className = "size-5" }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} animate-spin motion-reduce:animate-none`}>
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export const Retry = (p) => (
  <Svg {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </Svg>
);

export const Volume = (p) => (
  <Svg {...p}>
    <path d="M11 5 6 9H3v6h3l5 4z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    <path d="M18.5 5.5a9 9 0 0 1 0 13" />
  </Svg>
);

export const Info = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Svg>
);

export const Heart = (p) => (
  <Svg {...p}>
    <path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z" />
  </Svg>
);

export const Share = (p) => (
  <Svg {...p}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </Svg>
);

// A list with a play mark: keep playing verse after verse
export const PlayAll = (p) => (
  <Svg {...p}>
    <path d="M3 6h12M3 12h8M3 18h8" />
    <path d="M15 12.5v7l5.5-3.5z" fill="currentColor" />
  </Svg>
);

export const Close = (p) => (
  <Svg {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Svg>
);

export const Search = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);

export const Bookmark = ({ filled = false, ...p }) => (
  <Svg {...p}>
    <path d="M6 3h12v18l-6-4.5L6 21z" fill={filled ? "currentColor" : "none"} />
  </Svg>
);

export const SunSmall = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
);

export const Download = (p) => (
  <Svg {...p}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </Svg>
);

// Read mode: a small open book inside the corners of a full screen
export const ReadModeIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4" />
    <path d="M12 9.2c-1-.9-2.4-1.2-4.4-1.2v7.4c2 0 3.4.3 4.4 1.2 1-.9 2.4-1.2 4.4-1.2V8c-2 0-3.4.3-4.4 1.2Z" />
    <path d="M12 9.2v7.4" />
  </svg>
);

// A musical note; crossed out when off
export const Music = ({ off, ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="17.5" cy="16" r="2.5" />
    {off && <path d="M3 3l18 18" />}
  </svg>
);

// Two arrows going round (move on by itself)
export const Repeat = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M17 2l3 3-3 3" />
    <path d="M4 11V9a4 4 0 0 1 4-4h12" />
    <path d="M7 22l-3-3 3-3" />
    <path d="M20 13v2a4 4 0 0 1-4 4H4" />
  </svg>
);

// The Om sign, as tall as the text around it. Its shape is the letter ॐ from the font Tiro Devanagari
// Sanskrit (SIL Open Font License), drawn here so no font has to download for one letter.
export const Om = (p) => (
  <svg viewBox="0 0 986 1000" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M801 617Q780 617 755 609Q730 600 703 575Q676 550 648 503Q631 518 611 528Q591 537 565 537Q543 537 520 529Q496 521 479 510L475 512Q486 543 486 571Q486 615 465 651Q443 686 406 706Q368 726 320 726Q254 726 205 691Q155 656 116 599Q76 541 40 472L78 450Q96 483 117 518Q137 553 162 584Q187 615 218 634Q249 653 287 653Q321 653 350 637Q379 621 398 593Q416 565 416 529Q416 486 392 466Q367 446 334 446Q306 446 276 458Q246 469 223 480L180 407Q207 392 240 380Q272 368 306 368Q310 368 315 368Q342 349 356 324Q370 298 370 272Q370 244 353 226Q336 207 301 207Q271 207 228 221Q184 234 143 260L99 185Q143 159 188 147Q232 135 265 135Q312 135 345 156Q377 176 397 208Q417 240 427 273Q436 306 436 332Q436 347 431 367Q426 386 407 407Q429 434 456 452Q483 470 517 470Q552 470 577 452Q602 433 623 406Q644 379 666 353Q687 326 715 308Q742 289 782 289Q824 289 862 312Q899 334 923 374Q946 413 946 465Q946 511 927 545Q907 579 875 598Q842 617 801 617ZM384 23L418 5Q453 70 489 97Q525 123 558 123Q592 123 618 103Q644 82 663 52Q681 22 691 -5L760 48Q732 124 684 156Q635 188 584 188Q517 188 468 143Q418 97 384 23ZM678 469Q695 509 724 526Q752 543 774 543Q797 543 823 529Q848 515 866 488Q884 461 884 424Q884 392 867 371Q849 350 815 350Q783 350 760 369Q737 387 718 415Q698 442 678 469ZM555 -70L620 -5L555 58L491 -5L555 -70Z" />
  </svg>
);
