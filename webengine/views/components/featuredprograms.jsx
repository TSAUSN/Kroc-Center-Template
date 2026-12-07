// FeaturedPrograms — block: featured_programs (architecture §17; Figma homepage
// 30:2 "Programs and Classes", mobile 663:1867; prototype CategoryCard).
//
// ⚐ PROVISIONAL (Japheth, 2026-11-19): it features PROGRAMS for now. The design
// labels the cards categories (Aquatics, Fitness, Youth, Arts · "View
// Category"), v5 ⚐7 leaves categories vs programs open, and the question is with
// the client. Switching to categories means a categories relation and the
// tr_program_categories rows; the card itself stays.
//
// Card data:
//   name + link   the program's tr_programs row (Traction Rec; the URL is its
//                 page). A program Traction Rec turns off (active = 0) drops out.
//   icon          the program page's Program Icon; else a glyph from its name
//   blurb         the program page's Card Summary, else its Hero Subtitle.
//                 Traction Rec has no program descriptions (0/22).
// Order: as picked (the relation's CSV), not Traction Rec's.
// Columns follow the count (4 -> 4-up, as designed); mobile stacks.
// Desktop: a navy-50 -> area band with the icon chip low-left over the copy.
// Mobile: no band, the chip sits above the title (mobile design).
// With nothing to show, a message and the catalog link (as on featured_cards).
//
// Loads after catalog.jsx (CatalogIcon, krocExternalUrl, krocPlainText) and
// catalogdata.jsx (krocTrRows, krocDsActive).

const KROC_FP_PROGRAM_COLS = {
  1: "lg:grid-cols-[minmax(0,405px)]",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4"
};

function FeaturedProgramCard(props) {
  const c = props.card || {};
  const chip = (size) => (
    <span
      className={cx(
        "inline-flex flex-none items-center justify-center text-primary",
        size === "lg"
          ? "h-14 w-14 rounded-[14px] bg-white"
          : "h-10 w-10 rounded-[10px] bg-primary-subtle"
      )}
    >
      <CatalogIcon url={c.iconUrl} name={c.title} size={size === "lg" ? "h-6 w-6" : "h-5 w-5"} />
    </span>
  );
  return (
    <a
      href={c.url || undefined}
      className="group flex h-full flex-col overflow-hidden rounded-card bg-surface transition hover:shadow-card"
    >
      <div className="hidden h-40 flex-none items-end bg-[linear-gradient(135deg,var(--color-brand-navy-50)_0%,var(--color-brand-area)_100%)] px-6 pb-6 lg:flex">
        {chip("lg")}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-5 lg:px-6 lg:pb-6">
        <div className="mb-3 lg:hidden">{chip("sm")}</div>
        <h3 className="mb-1.5 text-[19px] leading-[1.25] text-content lg:text-[22px]">{c.title}</h3>
        {!!c.summary && (
          <p className="mb-4 text-[13px] leading-[1.6] text-content lg:mb-[18px] lg:min-h-[2lh] lg:text-[13.5px]">
            {c.summary}
          </p>
        )}
        <span className="btn btn-secondary btn-sm mt-auto self-start">
          <Icon className="h-3.5 w-3.5" id="#i-arrowur" /> View Program
        </span>
      </div>
    </a>
  );
}

function FeaturedPrograms(props) {
  const d = props.data || {};
  const heading = String(d.heading || "").trim() || "Programs and Classes";
  const allUrl = krocExternalUrl(String(d.viewAllLink || "").trim()) || d.catalogUrl || "";
  const order = String(d.zuids || "")
    .split(",")
    .map((z) => z.trim());

  // The program pages the view printed, by URL (rows carry their page's URL).
  const pages = {};
  [].concat(d.pages || []).forEach((p) => {
    if (p && p.url) {
      pages[p.url] = p;
    }
  });

  const cards = krocTrRows(d.programs)
    .filter(krocDsActive)
    .map((row) => {
      const page = pages[row.url] || {};
      return {
        id: row.zuid,
        title: String(row.name || "").trim(),
        url: row.url || "",
        iconUrl: page.icon || "",
        summary: String(page.summary || "").trim() || String(page.subtitle || "").trim(),
        rank: order.indexOf(page.zuid)
      };
    })
    .filter((c) => c.title)
    .sort((a, b) => (a.rank < 0 ? 999 : a.rank) - (b.rank < 0 ? 999 : b.rank));

  const cols = KROC_FP_PROGRAM_COLS[Math.min(cards.length, 4)] || KROC_FP_PROGRAM_COLS[4];

  return (
    <div>
      <div className="mb-3.5 flex items-baseline justify-between gap-4 lg:mb-5">
        <h2 className="text-[22px] leading-[1.2] text-content lg:text-heading-md lg:leading-[1.25]">
          {heading}
        </h2>
        {!!allUrl && (
          <a
            href={allUrl}
            className="inline-flex flex-none items-center gap-1.5 text-[13px] text-secondary hover:underline"
          >
            <span className="lg:hidden">All Programs</span>
            <span className="hidden lg:inline">View All Programs</span>
            <Icon className="h-3.5 w-3.5" id="#i-arrowur" />
          </a>
        )}
      </div>
      {cards.length > 0 ? (
        <div className={cx("grid grid-cols-1 items-stretch gap-3.5 lg:gap-4", cols)}>
          {cards.map((c) => (
            <FeaturedProgramCard key={c.id || c.title} card={c} />
          ))}
        </div>
      ) : (
        <div className="rounded-card bg-surface px-6 py-12 text-center text-[14.5px] text-content-muted">
          No programs are featured right now.
          {!!allUrl && " "}
          {!!allUrl && (
            <a href={allUrl} className="text-secondary underline decoration-primary">
              Browse all programs
            </a>
          )}
        </div>
      )}
    </div>
  );
}
