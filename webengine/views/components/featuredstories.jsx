// FeaturedStories — block: featured_stories. Display Mode:
//   carousel  the swipe rail (StoryCarousel, cards.jsx)
//   grid      rows of three StoryCards
//   featured  "Featured + List" (2026-11-19): the homepage Kroc Highlights
//             design (Figma 30:2; prototype LatestStories). The first pick is a
//             large photo card beside the next three as compact cards (7fr 5fr).
//             Mobile (663:1867): the large card, then the rest as a swipe rail.
// Stories keep the editor's pick order (the relation's CSV).
// `view_all_label`, when filled, adds a link to the stories list beside the
// heading ("View All Highlights"); empty = no link, so the variants already
// placed elsewhere don't change.
// Loads after cards.jsx (krocStoryToCard, StoryCard, StoryCarousel).

// Large card: photo under a bottom-weighted scrim, category chip, big title,
// excerpt, then date | author and Read Article under a hairline.
function StorySpotlight(props) {
  const c = props.card || {};
  return (
    <a
      href={c.url || undefined}
      className="group relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-card bg-brand-ink text-white lg:min-h-[540px]"
    >
      {(c.large || c.image) && (
        <img
          src={c.large || c.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_35%,rgba(0,0,0,0.82)_100%)]"></div>
      {c.category && (
        <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-[11px] py-[5px] text-[12px] text-content lg:left-6 lg:top-6">
          <span className="h-3.5 w-3.5 flex-none rounded-[3px] bg-primary"></span>
          {c.category}
        </span>
      )}
      <div className="relative z-10 px-[18px] pb-[18px] lg:px-7 lg:pb-6">
        <h3 className="mb-2.5 max-w-[520px] text-[24px] leading-[1.12] tracking-[-0.01em] text-white lg:mb-3.5 lg:text-[38px] lg:leading-[1.1]">
          {c.title}
        </h3>
        {c.excerpt && (
          <p className="mb-3.5 line-clamp-3 max-w-[520px] text-[13px] leading-[1.6] text-white/90 lg:mb-[22px] lg:text-[15px]">
            {c.excerpt}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/20 pt-3 text-[12px] text-white/85 lg:pt-4 lg:text-[13px]">
          <span>{[c.date, c.author && "By " + c.author].filter(Boolean).join("  |  ")}</span>
          <span className="hidden items-center gap-1.5 text-[14px] text-white group-hover:underline lg:inline-flex">
            {c.ctaLabel || "Read Article"} <Icon className="h-3.5 w-3.5" id="#i-arrowur" />
          </span>
        </div>
      </div>
    </a>
  );
}

// Compact side card (desktop): 160px photo with the category chip, title,
// date · author, Read Article.
function StoryListCard(props) {
  const c = props.card || {};
  return (
    <a
      href={c.url || undefined}
      className="group grid flex-1 grid-cols-[160px_1fr] overflow-hidden rounded-2xl bg-surface hover:shadow-card"
    >
      <div className="relative min-h-[120px] bg-brand-ink">
        {c.image && (
          <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {c.category && (
          <span className="absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-[9px] py-1 text-[11px] text-content">
            <span className="h-3 w-3 flex-none rounded-[3px] bg-primary"></span>
            {c.category}
          </span>
        )}
      </div>
      <div className="flex flex-col justify-between gap-2 px-[18px] py-4">
        <div>
          <h4 className="mb-1.5 line-clamp-2 text-[15.5px] leading-[1.3] text-content">
            {c.title}
          </h4>
          <div className="text-[12px] text-content-muted">
            {[c.date, c.author && "By " + c.author].filter(Boolean).join(" · ")}
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[12.5px] text-secondary group-hover:underline">
          {c.ctaLabel || "Read Article"} <Icon className="h-3 w-3" id="#i-arrowur" />
        </span>
      </div>
    </a>
  );
}

function FeaturedStories(props) {
  const d = props.data || {};

  const order = String(d.zuids || "")
    .split(",")
    .map((z) => z.trim());
  const rank = (z) => {
    const i = order.indexOf(z);
    return i < 0 ? order.length : i;
  };
  const cards = []
    .concat(d.stories || [])
    .flat()
    .filter(Boolean)
    .map((row) => {
      const c = krocStoryToCard(row);
      c.large = /^https?:\/\//.test(String(row.large || "")) ? row.large : "";
      return c;
    })
    .sort((a, b) => rank(a.zuid) - rank(b.zuid));

  if (!cards.length) {
    return null;
  }

  const title = d.title || "Kroc Highlights";
  const mode = String(d.displayMode || "").toLowerCase();
  const label = String(d.viewAllLabel || "").trim();
  const viewAll = label && d.storiesUrl && (
    <a
      href={d.storiesUrl}
      className="inline-flex flex-none items-center gap-1.5 text-[13px] text-secondary hover:underline"
    >
      {label} <Icon className="h-3.5 w-3.5" id="#i-arrowur" />
    </a>
  );
  const head = (
    <div className="mb-3.5 flex items-baseline justify-between gap-4 lg:mb-[18px]">
      <h3 className="text-[22px] leading-[1.2] text-content lg:text-heading-md lg:leading-[1.25]">
        {title}
      </h3>
      {viewAll}
    </div>
  );

  if (mode.indexOf("featured") !== -1) {
    const lead = cards[0];
    const rest = cards.slice(1, 4);
    return (
      <div>
        {head}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[7fr_5fr] lg:items-stretch lg:gap-4">
          <StorySpotlight card={lead} />
          {rest.length > 0 && (
            <React.Fragment>
              <div className="hidden flex-col gap-3 lg:flex">
                {rest.map((c) => (
                  <StoryListCard key={c.zuid || c.title} card={c} />
                ))}
              </div>
              <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 scrollbar-none lg:hidden">
                {rest.map((c) => (
                  <div key={c.zuid || c.title} className="w-[80%] flex-none snap-start">
                    <StoryCard card={c} />
                  </div>
                ))}
              </div>
            </React.Fragment>
          )}
        </div>
      </div>
    );
  }

  if (mode.indexOf("grid") !== -1) {
    return (
      <div>
        {head}
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <StoryCard key={c.zuid || c.title} card={c} />
          ))}
        </div>
      </div>
    );
  }

  return <StoryCarousel title={title} cards={cards} action={viewAll} />;
}
