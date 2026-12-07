// Events — the [events] pageset (Figma 6.11 Event Detail 95:1493 / mobile
// 663:2622, Card · Event 57:19 / M · Card · Event 115:201). Shared helpers, the
// event card (Other Events now; the Events list and the homepage's Featured
// Cards later) and the detail page.
//
// Prices are text fields typed by the editor ("Free", "$5"): Traction Rec has no
// events object to read a price from (KROC-draft/events.md).
//
// Location (Erin, Figma 1871659002): `show_location` hides the line on the card
// and the page (empty = shown, the field defaults to Yes). `room` is the space
// on the centre's own site: on a card it stands in for the address (the centre
// is redundant there); on the page it sits above the address.
//
// Contact email follows D-17: never printed, a mailto behind "Email {first
// name}", as on the People cards.
//
// Loads after catalog.jsx (krocExternalUrl) and catalogdetail.jsx (ShareLinks).

// Date & Time fields arrive as "2027-03-13 10:00:00.000000". new Date() would
// read that as UTC, so build the local date from its parts.
const krocEventTime = (s) => {
  const p = String(s || "")
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map(Number);
  if (p.length < 3) {
    return null;
  }
  const d = new Date(p[0], p[1] - 1, p[2], p[3] || 0, p[4] || 0);
  return isNaN(d.getTime()) ? null : d;
};

// Media calls on an empty field still print a query string ("?width=800"), so
// only a real URL counts as an image.
const krocEventImage = (v) => {
  const s = String(v || "").trim();
  return /^https?:\/\//.test(s) ? s : "";
};

// "10:00 AM" (long) or "10 AM" (short: the card drops ":00").
const krocEventClock = (d, short) => {
  const h = d.getHours() % 12 || 12;
  const m = d.getMinutes();
  const ap = d.getHours() < 12 ? "AM" : "PM";
  if (short && m === 0) {
    return h + " " + ap;
  }
  return h + ":" + (m < 10 ? "0" + m : m) + " " + ap;
};

// long:  "Saturday, March 13, 2027 · 10:00 AM – 1:00 PM"  (detail page)
// short: "March 13, 2027 · 10 AM – 1 PM"                  (card)
// An end on another day prints both dates. A start at midnight with no end is
// treated as an all-day event and prints no time.
const krocEventWhen = (e, short) => {
  const a = krocEventTime(e.start);
  if (!a) {
    return "";
  }
  const b = krocEventTime(e.end);
  const dateOpts = short
    ? { month: "long", day: "numeric", year: "numeric" }
    : { weekday: "long", month: "long", day: "numeric", year: "numeric" };
  const date = (d) => d.toLocaleDateString("en-US", dateOpts);
  const timed = a.getHours() + a.getMinutes() > 0 || !!b;
  if (b && b.toDateString() !== a.toDateString()) {
    return (
      date(a) +
      (timed ? " · " + krocEventClock(a, short) : "") +
      " – " +
      date(b) +
      (timed ? " · " + krocEventClock(b, short) : "")
    );
  }
  if (!timed) {
    return date(a);
  }
  return (
    date(a) +
    " · " +
    krocEventClock(a, short) +
    (b && b.getTime() > a.getTime() ? " – " + krocEventClock(b, short) : "")
  );
};

// Past once it has ended (or, with no end, once its start day is over).
const krocEventIsPast = (e, now) => {
  const end = krocEventTime(e.end);
  const start = krocEventTime(e.start);
  const at = now || new Date();
  if (end) {
    return end.getTime() < at.getTime();
  }
  if (start) {
    const dayEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
    return dayEnd.getTime() <= at.getTime();
  }
  return false;
};

// Google Maps wants commas, not the "·" the address uses between venue and street.
const krocEventMapQuery = (address) => String(address || "").replace(/\s*·\s*/g, ", ");

// Google Calendar template link for a one-off event.
const krocEventCalendarUrl = (e) => {
  const a = krocEventTime(e.start);
  if (!a) {
    return "";
  }
  const b = krocEventTime(e.end) || new Date(a.getTime() + 60 * 60 * 1000);
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const stamp = (d) =>
    "" +
    d.getFullYear() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    "T" +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    "00";
  const params = new URLSearchParams();
  params.set("action", "TEMPLATE");
  params.set("text", e.title || "Event");
  params.set("dates", stamp(a) + "/" + stamp(b));
  if (e.showLocation && e.address) {
    params.set("location", krocEventMapQuery(e.address));
  }
  return "https://calendar.google.com/calendar/render?" + params.toString();
};

// One shape for every event the views print: toJson() data plus the resolved
// images and URL. `raw.item` is the toJson() object; its fields sit at the top
// level, with meta under `meta`.
const krocEventFromItem = (raw) => {
  const r = raw || {};
  const it = r.item || {};
  const text = (v) => String(v == null ? "" : v).trim();
  return {
    zuid: (it.meta && it.meta.zuid) || it.zuid || "",
    title: text(it.title),
    excerpt: text(it.excerpt),
    body: text(it.event_body),
    start: text(it.start_datetime),
    end: text(it.end_datetime),
    memberPrice: text(it.member_price),
    publicPrice: text(it.public_price),
    registerUrl: krocExternalUrl(text(it.register_link)),
    // empty = shown: the field defaults to Yes, and older items have no value
    showLocation: String(it.show_location) !== "0",
    room: text(it.room),
    address: text(it.address),
    contactName: text(it.contact_name),
    contactEmail: text(it.contact_email),
    contactPhone: text(it.contact_phone),
    artwork: text(it.artwork_mode)
      .toLowerCase()
      .replace(/[\s_]+/g, "-"),
    hero: krocEventImage(r.hero),
    heroMobile: krocEventImage(r.heroMobile),
    thumb: krocEventImage(r.thumb) || krocEventImage(r.hero),
    url: text(r.url)
  };
};

// Members / Public price pair. `size` "lg" is the detail sidebar.
function EventPrices(props) {
  const e = props.event || {};
  if (!e.memberPrice && !e.publicPrice) {
    return null;
  }
  const lg = props.size === "lg";
  const cell = (label, value) =>
    !!value && (
      <div>
        <div
          className={cx(
            "text-content-muted",
            lg ? "mb-0.5 text-[11.5px]" : "text-[11px] uppercase tracking-[0.02em]"
          )}
        >
          {label}
        </div>
        <div className={cx(lg ? "text-[18px] text-secondary" : "text-[14px] text-content")}>
          {value}
        </div>
      </div>
    );
  return (
    <div className={cx("flex", lg ? "gap-7" : "gap-[18px]", props.className)}>
      {cell("Members", e.memberPrice)}
      {cell("Public", e.publicPrice)}
    </div>
  );
}

// Card · Event: image, title, date, excerpt, location, prices, View Event.
// `past` adds the prototype's "Past Event" chip on the image and fades the
// card slightly; past events stay on the site rather than being removed (6.10).
function EventCard(props) {
  const e = props.event || {};
  const where = e.showLocation ? e.room || e.address : "";
  return (
    <div
      className={cx(
        "flex h-full flex-col overflow-hidden rounded-card bg-surface",
        props.past && "opacity-90"
      )}
    >
      <a href={e.url || undefined} className="block" tabIndex={-1} aria-hidden="true">
        <div className="relative aspect-[2/1] w-full bg-surface-muted">
          {e.thumb && (
            <img
              src={e.thumb}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          {props.past && (
            <span className="absolute left-3.5 top-3.5 z-10 inline-flex rounded-full bg-[rgba(28,27,31,0.72)] px-[11px] py-1 text-[11.5px] tracking-[0.02em] text-white">
              Past Event
            </span>
          )}
        </div>
      </a>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-[18px] lg:px-[23px] lg:pb-[23px] lg:pt-[22px]">
        <h3 className="mb-1.5 text-[17px] leading-[1.3] text-content lg:text-[19px]">
          <a href={e.url || undefined} className="hover:text-primary">
            {e.title}
          </a>
        </h3>
        <div className="mb-1.5 text-[13px] text-content-muted lg:text-[14px]">
          {krocEventWhen(e, true)}
        </div>
        {!!e.excerpt && (
          <p className="mb-1.5 line-clamp-2 text-[13px] leading-[1.4] text-content-muted lg:text-[14px]">
            {e.excerpt}
          </p>
        )}
        {!!where && (
          <a
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(krocEventMapQuery(e.address))
            }
            target="_blank"
            rel="noopener noreferrer"
            className="mb-2.5 truncate text-[13px] text-secondary underline lg:text-[14px]"
          >
            {where}
          </a>
        )}
        <EventPrices event={e} className="mb-4" />
        <a href={e.url || undefined} className="btn btn-secondary btn-block mt-auto">
          View Event
        </a>
      </div>
    </div>
  );
}

// "Other Events": the next upcoming events, soonest first. A grid of three on
// desktop; a swipe rail on mobile, with an "All Events" link (mobile design).
function OtherEvents(props) {
  const now = new Date();
  const list = []
    .concat(props.events || [])
    .filter((e) => e && e.title && !krocEventIsPast(e, now))
    .sort((a, b) => {
      const x = krocEventTime(a.start);
      const y = krocEventTime(b.start);
      return (x ? x.getTime() : 0) - (y ? y.getTime() : 0);
    })
    .slice(0, 3);
  if (!list.length) {
    return null;
  }
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={KROC_SECTION_HEAD}>Other Events</h2>
        {!!props.allUrl && (
          <a
            href={props.allUrl}
            className="inline-flex flex-none items-center gap-1.5 text-[13px] text-secondary lg:hidden"
          >
            All Events <Icon className="h-3.5 w-3.5" id="#i-arrowur" />
          </a>
        )}
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto px-4 pb-1 scrollbar-none lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
        {list.map((e) => (
          <div key={e.zuid || e.title} className="w-[85%] flex-none snap-start lg:w-auto">
            <EventCard event={e} />
          </div>
        ))}
      </div>
    </div>
  );
}

// One labelled fact in the Details sidebar.
function EventFact(props) {
  return (
    <div className={cx("mb-3", props.className)}>
      <div className="mb-1 text-[13px] text-content-muted">{props.label}</div>
      {props.children}
    </div>
  );
}

const KROC_EVENT_BODY_CLAMP = 700; // characters of body text before "View More"

// Event Detail: back link + share, title, 16:7 hero, then the Details sidebar
// beside About the Event + Contact. Desktop draws both halves in one white card;
// mobile puts Details in its own card and runs About and Contact on the page
// background (both per design).
function EventDetail(props) {
  const d = props.data || {};
  const e = krocEventFromItem(d.event);
  const past = krocEventIsPast(e);
  const when = krocEventWhen(e, false);
  const calendarUrl = past ? "" : krocEventCalendarUrl(e);
  const mapQuery = krocEventMapQuery(e.address);
  const showPlace = e.showLocation && (!!e.room || !!e.address);
  const preDesigned = e.artwork === "pre-designed" && !!e.heroMobile;

  const bodyText = krocTextLength(e.body);
  const long = bodyText > KROC_EVENT_BODY_CLAMP;
  const [open, setOpen] = React.useState(false);
  const bodyHtml = { __html: e.body };

  const firstName = e.contactName.split(/[\s·,]+/)[0] || "us";
  const hasContact = !!(e.contactName || e.contactEmail || e.contactPhone);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <a
          href={d.allUrl || undefined}
          className="inline-flex items-center gap-1.5 text-[13.5px] text-brand-red-300 hover:underline"
        >
          <Icon className="h-3.5 w-3.5 rotate-90" id="#i-chev" /> Return to all events
        </a>
        <ShareLinks title={e.title} label="Share Event" />
      </div>

      <h1 className="mb-3.5 text-[27px] leading-[1.15] text-content lg:mb-4 lg:text-heading-lg">
        {e.title}
      </h1>

      <div className="relative aspect-16/7 w-full overflow-hidden rounded-card bg-surface-muted">
        {e.hero && (
          <picture>
            {preDesigned && <source media="(max-width: 1023px)" srcSet={e.heroMobile} />}
            <img src={e.hero} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
        )}
      </div>

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[320px_1fr] lg:gap-12 lg:rounded-card lg:bg-surface lg:px-12 lg:py-10">
        <aside className="rounded-card bg-surface p-[22px] lg:rounded-none lg:bg-transparent lg:p-0">
          <h2 className="mb-3.5 text-[19px] leading-[1.25] text-content lg:mb-4 lg:text-heading-sm">
            Details
          </h2>

          {!!when && (
            <EventFact label="Date & Time">
              <div className="text-[15px] leading-[1.45] text-content lg:text-[16px]">{when}</div>
              {!!calendarUrl && (
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-[13.5px] text-brand-red-300 hover:underline"
                >
                  <Icon className="h-3.5 w-3.5" id="#i-cal" /> Add to Calendar
                </a>
              )}
            </EventFact>
          )}

          {(!!e.memberPrice || !!e.publicPrice) && (
            <EventFact label="Price" className="mt-4">
              <EventPrices event={e} size="lg" />
            </EventFact>
          )}

          {past ? (
            <span className="btn btn-block mt-4 cursor-default bg-surface-muted text-content-muted">
              This event has ended
            </span>
          ) : (
            !!e.registerUrl && (
              <a href={e.registerUrl} className="btn btn-primary btn-block mt-4">
                Register Here
              </a>
            )
          )}

          {showPlace && (
            <div className="mt-4 border-t border-black/5 pt-4">
              <EventFact label="Location">
                {!!e.room && <div className="text-[15px] text-content">{e.room}</div>}
                {!!e.address && (
                  <div
                    className={cx(
                      "leading-[1.45]",
                      e.room ? "text-[14px] text-content-muted" : "text-[15px] text-content"
                    )}
                  >
                    {e.address}
                  </div>
                )}
                {!!e.address && (
                  <a
                    href={
                      "https://www.google.com/maps/dir/?api=1&destination=" +
                      encodeURIComponent(mapQuery)
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-[13.5px] text-brand-red-300 hover:underline"
                  >
                    <Icon className="h-3.5 w-3.5" id="#i-pin" /> Directions
                  </a>
                )}
              </EventFact>
              {!!e.address && (
                <div className="relative mt-3 aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                  <iframe
                    title={"Map of " + e.address}
                    src={
                      "https://maps.google.com/maps?q=" +
                      encodeURIComponent(mapQuery) +
                      "&output=embed"
                    }
                    className="absolute inset-0 block h-full w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                </div>
              )}
            </div>
          )}
        </aside>

        <div className="mt-8 px-0.5 lg:mt-0 lg:px-0">
          <h2 className="mb-3 text-[22px] leading-[1.2] text-content lg:mb-3.5 lg:text-heading-sm">
            About the Event
          </h2>
          {bodyText > 0 && (
            <div
              className={cx(
                "kroc-prose text-[15px] leading-[1.6] text-content lg:text-[15.5px] lg:leading-[1.65]",
                long &&
                  !open &&
                  "max-h-[16em] overflow-hidden [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
              )}
              dangerouslySetInnerHTML={bodyHtml}
            ></div>
          )}
          {long && (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-[14.5px] text-secondary underline decoration-primary underline-offset-4"
            >
              {open ? "View Less" : "View More"}
              <Icon className={cx("h-3.5 w-3.5", open ? "rotate-180" : "")} id="#i-chev" />
            </button>
          )}

          {hasContact && (
            <div className="mt-6 border-t border-black/10 pt-5 lg:border-black/5">
              <h3 className="mb-2.5 text-[19px] leading-[1.25] text-content lg:text-[20px]">
                Contact
              </h3>
              {!!e.contactName && (
                <div className="mb-2 text-[15px] text-content">{e.contactName}</div>
              )}
              {!!e.contactEmail && (
                <a
                  href={"mailto:" + e.contactEmail}
                  className="mb-1.5 flex w-fit items-center gap-2 text-[14.5px] text-secondary underline decoration-primary underline-offset-4"
                >
                  <Icon className="h-3.5 w-3.5 text-brand-red-300" id="#i-mail" />
                  {"Email " + firstName}
                </a>
              )}
              {!!e.contactPhone && (
                <a
                  href={"tel:" + e.contactPhone.replace(/[^0-9+]/g, "")}
                  className="flex w-fit items-center gap-2 text-[14.5px] text-secondary underline decoration-primary underline-offset-4"
                >
                  <Icon className="h-3.5 w-3.5 text-brand-red-300" id="#i-phone" />
                  {e.contactPhone}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Month key "2027-03" and label "March 2027" for the month filter.
const krocEventMonthKey = (e) => {
  const d = krocEventTime(e.start);
  return d ? d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) : "";
};
const krocEventMonthLabel = (key) => {
  const p = key.split("-").map(Number);
  return new Date(p[0], p[1] - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });
};

const KROC_EVENTS_PAGE_SIZE = 6;

// The tab lives in the URL (?view=past) so a link can open the Past list.
const krocEventsViewFromUrl = () =>
  new URLSearchParams(window.location.search).get("view") === "past" ? "past" : "upcoming";

// A white select with the design's chevron (the prototype's .kroc-input).
function EventsSelect(props) {
  return (
    <label className="relative inline-flex">
      <span className="sr-only">{props.label}</span>
      <select
        value={props.value}
        onChange={(ev) => props.onChange(ev.target.value)}
        className="h-[38px] cursor-pointer appearance-none rounded-input bg-surface py-0 pl-3.5 pr-9 text-[14px] text-content focus:outline-none"
      >
        {props.options.map((o) => (
          <option key={o[0]} value={o[0]}>
            {o[1]}
          </option>
        ))}
      </select>
      <Icon
        className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-content-muted"
        id="#i-chev"
      />
    </label>
  );
}

// Events Root (Figma 6.10 94:1357 / mobile 148:1097): Upcoming / Past tabs,
// month filter, sort, search, a count line, the card grid and pagination.
// Every event is printed by the page; the split into upcoming and past uses
// the visitor's clock, like the detail page.
function EventsList(props) {
  const all = [].concat(props.events || []).filter((e) => e && e.title);
  const [view, setView] = React.useState(krocEventsViewFromUrl);
  const [month, setMonth] = React.useState("");
  const [sort, setSort] = React.useState("");
  const [q, setQ] = React.useState("");
  const [page, setPage] = React.useState(1);
  const topRef = React.useRef(null);

  const past = view === "past";
  // Upcoming reads soonest first, Past most recent first, unless the visitor
  // picks the other order.
  const order = sort || (past ? "latest" : "soonest");
  const now = new Date();
  const inView = all.filter((e) => krocEventIsPast(e, now) === past);
  const months = inView
    .map(krocEventMonthKey)
    .filter((k, i, a) => k && a.indexOf(k) === i)
    .sort();
  const needle = q.trim().toLowerCase();
  const shown = inView
    .filter((e) => !month || krocEventMonthKey(e) === month)
    .filter(
      (e) =>
        !needle ||
        [e.title, e.excerpt, e.room, e.address].join(" ").toLowerCase().indexOf(needle) !== -1
    )
    .sort((a, b) => {
      const x = krocEventTime(a.start);
      const y = krocEventTime(b.start);
      const diff = (x ? x.getTime() : 0) - (y ? y.getTime() : 0);
      return order === "latest" ? -diff : diff;
    });

  const pageCount = Math.max(1, Math.ceil(shown.length / KROC_EVENTS_PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const first = (current - 1) * KROC_EVENTS_PAGE_SIZE;
  const rows = shown.slice(first, first + KROC_EVENTS_PAGE_SIZE);

  const pick = (next) => {
    setView(next);
    setMonth("");
    setSort("");
    setPage(1);
    const url = new URL(window.location.href);
    if (next === "past") {
      url.searchParams.set("view", "past");
    } else {
      url.searchParams.delete("view");
    }
    window.history.replaceState(null, "", url.toString());
  };
  const goPage = (p) => {
    setPage(p);
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const noun = past ? "past" : "upcoming";
  const count = shown.length
    ? first + 1 + " – " + (first + rows.length) + " of " + shown.length + " " + noun + " events"
    : "";
  const monthOptions = [["", "All months"]].concat(months.map((k) => [k, krocEventMonthLabel(k)]));
  const sortOptions = [
    ["soonest", "Sort: Soonest"],
    ["latest", past ? "Sort: Most recent" : "Sort: Latest"]
  ];

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="mb-3 flex flex-col gap-3 lg:mb-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2" role="tablist" aria-label="Events">
          {[
            ["upcoming", "Upcoming"],
            ["past", "Past"]
          ].map((t) => (
            <button
              key={t[0]}
              type="button"
              role="tab"
              aria-selected={view === t[0]}
              onClick={() => pick(t[0])}
              className={cx(
                "cursor-pointer rounded-full border-0 px-[15px] py-2 text-[14px] leading-none",
                view === t[0]
                  ? "bg-primary text-white"
                  : "bg-surface-muted text-content hover:bg-black/10"
              )}
            >
              {t[1]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <EventsSelect
            label="Month"
            value={month}
            options={monthOptions}
            onChange={(v) => {
              setMonth(v);
              setPage(1);
            }}
          />
          <EventsSelect
            label="Sort"
            value={order}
            options={sortOptions}
            onChange={(v) => {
              setSort(v);
              setPage(1);
            }}
          />
          <div className="relative w-full lg:w-[270px]">
            <Icon
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted"
              id="#i-search"
            />
            <input
              type="search"
              value={q}
              onChange={(ev) => {
                setQ(ev.target.value);
                setPage(1);
              }}
              placeholder="Search events"
              aria-label="Search events"
              className="h-[42px] w-full rounded-input bg-surface pl-10 pr-4 text-[14px] text-content placeholder:text-content-muted focus:outline-none"
            />
          </div>
        </div>
      </div>

      {!!count && <div className="mb-[18px] text-[13px] text-content-muted">{count}</div>}

      {rows.length > 0 ? (
        <div className="grid grid-cols-1 items-stretch gap-3.5 md:grid-cols-2 lg:grid-cols-3 lg:gap-4 lg:gap-y-6">
          {rows.map((e) => (
            <EventCard key={e.zuid || e.title} event={e} past={past} />
          ))}
        </div>
      ) : (
        <div className="mt-[18px] rounded-card bg-surface px-6 py-16 text-center text-content-muted">
          {needle || month
            ? "No " + noun + " events match. Try another month or search."
            : past
              ? "No past events yet."
              : "No upcoming events right now. Check back soon."}
        </div>
      )}

      {pageCount > 1 && (
        <div className="mt-10 flex justify-center">
          <Pagination page={current} pageCount={pageCount} onPage={goPage} />
        </div>
      )}
    </div>
  );
}
