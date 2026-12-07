// FeaturedCards — block: featured_cards (architecture 7.20, SCHEMA-28; Figma
// homepage 30:2 "Featured Classes & Events", mobile 663:1867). Erin asked to
// combine Featured Classes and Featured Events into one block (💬1835746542).
//
// Two sources, one row:
//   featured_classes  class pages -> ClassCard (catalogcards.jsx), live
//                                    Traction Rec data from tr_classes
//   featured_events   events      -> EventCard (events.jsx)
// Two relation fields, not one mixed list: a repeater can't hold a relation.
// Courses and custom promo cards were in the first build and removed on
// 2026-11-19 (Japheth): classes and events are the only concrete asks.
//
// Order (Japheth): by date, soonest first: classes by start date, events by
// start. Expiry: a class whose registration closed (tr_classes active = 0) and
// a past event drop out. With nothing left, the block says so (Japheth: an
// empty message, not a blank gap).
//
// Desktop: 3 per row, wrapping. Mobile: a swipe rail (design).
//
// Loads after catalogcards.jsx (ClassCard) and events.jsx (EventCard,
// krocEventFromItem).

// Page lookups the block view printed, keyed by page URL (the dataset rows
// carry the URL of their page, not its ZUID).
const krocFcPagesByUrl = (pages) => {
  const out = {};
  [].concat(pages || []).forEach((p) => {
    if (p && p.url) {
      out[p.url] = p;
    }
  });
  return out;
};

function FeaturedCards(props) {
  const d = props.data || {};
  const now = new Date();
  const heading = String(d.heading || "").trim() || "Featured Classes & Events";
  const classPages = krocFcPagesByUrl(d.classPages);

  // { key, date, node }, sorted by date below
  const cards = [];

  krocTrRows(d.classes)
    .filter(krocDsActive)
    .forEach((row) => {
      const c = krocDsClassToCard(row);
      const page = classPages[row.url] || {};
      c.image = page.image || "";
      c.kind = krocLabelCase(page.kind || "");
      cards.push({
        key: "c-" + c.zuid,
        date: krocParseDate(row.start_date),
        node: <ClassCard item={c} />
      });
    });

  []
    .concat(d.events || [])
    .map(krocEventFromItem)
    .filter((e) => e.title && !krocEventIsPast(e, now))
    .forEach((e) => {
      cards.push({
        key: "e-" + e.zuid,
        date: krocEventTime(e.start),
        node: <EventCard event={e} />
      });
    });

  // A card with no date (a class row missing its start date) goes last.
  const at = (c) => (c.date ? c.date.getTime() : Infinity);
  cards.sort((a, b) => at(a) - at(b));

  return (
    <div>
      <h2 className={KROC_SECTION_HEAD}>{heading}</h2>
      {cards.length > 0 ? (
        <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 items-stretch gap-3.5 overflow-x-auto px-4 pb-1 scrollbar-none lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:gap-y-6 lg:overflow-visible lg:px-0">
          {cards.map((c) => (
            <div key={c.key} className="w-[85%] flex-none snap-start lg:w-auto">
              {c.node}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-card bg-surface px-6 py-12 text-center text-[14.5px] text-content-muted">
          No classes or events are featured right now.{" "}
          <a href="/categories-page/" className="text-secondary underline decoration-primary">
            Browse classes
          </a>{" "}
          or{" "}
          <a href="/events/" className="text-secondary underline decoration-primary">
            see all events
          </a>
          .
        </div>
      )}
    </div>
  );
}
