// Volunteers — the [volunteer_opportunities] pageset (detail, Figma 6.14:
// desktop 98:1912, mobile 663:2845) and the [volunteer_opportunities_page]
// index (6.13: desktop 97:1713, mobile 663:2786). Architecture v5 §35–36.
//
// Detail mirrors Event Detail: back link + share, eyebrow + title, 16:7 hero,
// then a Details sidebar (date range, shifts, location, required trainings,
// Sign Up, Add to Calendar, contact) beside About + the Role Requirements
// callout. Blocks (gallery, FAQs) come from the item's own Freestyle layout.
// Desktop draws both halves in one white card; mobile puts the sidebar in its
// own card and runs About on the page background (both per design).
//
// Index: hero from the page item's fields (HeroBlock), "Volunteer With Us" =
// every current opportunity (an index that lists them, rather than a
// hand-picked featured block), the Highlight card (photo left) and the Why
// Volunteer card (photo right), then the page's Freestyle blocks.
//
// Dates are Date & Time fields but only the day is read (times live in Shifts).
// No end date = ongoing (v5 §36). An opportunity whose end date has passed
// shows "This opportunity has ended" and drops off the lists (visitor's clock).
// Contact email follows D-17: a mailto behind "Email {first name}".
// The v5 "Golden API Failure Copy" is not built: there is no Golden
// integration yet (Golden = the volunteer platform the form is moving to).
//
// Loads after events.jsx (krocEventImage), cards.jsx (OppCard),
// featuredvolunteers.jsx (krocOppDate, krocOppDateline, krocOpportunityToCard),
// catalogdetail.jsx (ShareLinks) and hero.jsx (HeroBlock).

const krocVolText = (v) => String(v == null ? "" : v).trim();

// { item: <datasets/volunteer-opportunity.json>, hero, heroMobile, thumb, url }
const krocVolunteerFromItem = (raw) => {
  const r = raw || {};
  const it = r.item || {};
  const rows = (v) =>
    []
      .concat(v || [])
      .flat()
      .filter((x) => x && typeof x === "object");
  return {
    zuid: krocVolText(it.zuid),
    title: krocVolText(it.opportunity_title),
    excerpt: krocVolText(it.excerpt),
    about: krocVolText(it.about_this_opportunity),
    requirements: krocVolText(it.role_requirements),
    start: krocVolText(it.start_date),
    end: krocVolText(it.end_date),
    shifts: rows(it.shifts)
      .map((s) => ({ label: krocVolText(s.label), time: krocVolText(s.time) }))
      .filter((s) => s.label || s.time),
    trainings: rows(it.required_trainings)
      .map((t) => ({
        name: krocVolText(t.training_name).replace(/^🔒\s*/, ""),
        url: krocExternalUrl(krocVolText(t.training_url))
      }))
      .filter((t) => t.name),
    location: krocVolText(it.location),
    registerUrl: krocExternalUrl(krocVolText(it.register_link)),
    contactName: krocVolText(it.contact_name),
    contactEmail: krocVolText(it.contact_email),
    contactPhone: krocVolText(it.contact_phone),
    artwork: krocVolText(it.artwork_mode)
      .toLowerCase()
      .replace(/[\s_]+/g, "-"),
    hero: krocEventImage(r.hero),
    heroMobile: krocEventImage(r.heroMobile),
    thumb: krocEventImage(r.thumb) || krocEventImage(r.hero),
    url: krocVolText(r.url)
  };
};

// Ended once the end day is over; no end date = ongoing, never ended.
const krocVolunteerEnded = (o, now) => {
  const e = krocOppDate(o.end);
  if (!e) {
    return false;
  }
  const dayAfter = new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1);
  return dayAfter.getTime() <= (now || new Date()).getTime();
};

const krocVolDay = (d, year) =>
  d.toLocaleDateString(
    "en-US",
    year
      ? { weekday: "short", month: "short", day: "numeric", year: "numeric" }
      : { weekday: "short", month: "short", day: "numeric" }
  );

// "Mon, Jun 1 – Sat, Aug 7, 2027" · "Ongoing · from Mon, Jan 5, 2026"
const krocVolunteerRange = (o) => {
  const s = krocOppDate(o.start);
  const e = krocOppDate(o.end);
  if (s && e) {
    if (s.getTime() === e.getTime()) {
      return krocVolDay(s, true);
    }
    return krocVolDay(s, s.getFullYear() !== e.getFullYear()) + " – " + krocVolDay(e, true);
  }
  if (s) {
    return "Ongoing · from " + krocVolDay(s, true);
  }
  return e ? "Through " + krocVolDay(e, true) : "";
};

// Google Calendar all-day entry spanning the date range (no end = the start day).
const krocVolunteerCalendarUrl = (o) => {
  const s = krocOppDate(o.start);
  if (!s) {
    return "";
  }
  const e = krocOppDate(o.end) || s;
  const pad = (n) => (n < 10 ? "0" + n : "" + n);
  const day = (d) => "" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const after = new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1);
  const params = new URLSearchParams();
  params.set("action", "TEMPLATE");
  params.set("text", o.title || "Volunteer");
  params.set("dates", day(s) + "/" + day(after));
  if (o.location) {
    params.set("location", o.location.replace(/\s*·\s*/g, ", "));
  }
  return "https://calendar.google.com/calendar/render?" + params.toString();
};

// Current opportunities, soonest first.
const krocVolunteerCurrent = (list) => {
  const now = new Date();
  const t = (o) => {
    const d = krocOppDate(o.start);
    return d ? d.getTime() : 0;
  };
  return []
    .concat(list || [])
    .filter((o) => o && o.title && !krocVolunteerEnded(o, now))
    .sort((a, b) => t(a) - t(b));
};

const krocVolunteerToCard = (o) => ({
  zuid: o.zuid,
  title: o.title,
  dateline: krocOppDateline(o.start, o.end),
  excerpt: o.excerpt,
  ctaLabel: "",
  url: o.url,
  image: o.thumb
});

// A row of opportunity cards: 3-up grid on desktop, swipe rail on mobile.
function VolunteerCardRow(props) {
  const cards = [].concat(props.items || []).map(krocVolunteerToCard);
  return (
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 items-stretch gap-3.5 overflow-x-auto px-4 pb-1 scrollbar-none lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:gap-y-6 lg:overflow-visible lg:px-0">
      {cards.map((c) => (
        <div key={c.zuid || c.title} className="flex w-[85%] flex-none snap-start lg:w-auto">
          <OppCard card={c} />
        </div>
      ))}
    </div>
  );
}

// Section head with an optional link on the right.
function VolunteerHead(props) {
  return (
    <div className="mb-3.5 flex items-baseline justify-between gap-4 lg:mb-[18px]">
      <h2 className="text-[22px] leading-[1.2] text-content lg:text-heading-md lg:leading-[1.25]">
        {props.title}
      </h2>
      {!!props.linkUrl && (
        <a
          href={props.linkUrl}
          className="inline-flex flex-none items-center gap-1.5 text-[13px] text-secondary hover:underline"
        >
          {props.linkLabel} <Icon className="h-3.5 w-3.5" id="#i-arrowur" />
        </a>
      )}
    </div>
  );
}

// "Volunteer With Us" under a detail page: the other current opportunities.
function OtherOpportunities(props) {
  const list = krocVolunteerCurrent(props.items).slice(0, 3);
  if (!list.length) {
    return null;
  }
  return (
    <div>
      <VolunteerHead
        title="Volunteer With Us"
        linkUrl={props.allUrl}
        linkLabel="View All Opportunities"
      />
      <VolunteerCardRow items={list} />
    </div>
  );
}

function VolunteerFact(props) {
  return (
    <div className={cx("mb-4", props.className)}>
      <div className="mb-1 text-[13px] text-content-muted">{props.label}</div>
      {props.children}
    </div>
  );
}

function VolunteerDetail(props) {
  const d = props.data || {};
  const o = krocVolunteerFromItem(d.opportunity);
  const ended = krocVolunteerEnded(o);
  const range = krocVolunteerRange(o);
  const calendarUrl = ended ? "" : krocVolunteerCalendarUrl(o);
  const preDesigned = o.artwork === "pre-designed" && !!o.heroMobile;
  const aboutHtml = { __html: o.about };
  const reqHtml = { __html: o.requirements };
  const hasAbout = krocTextLength(o.about) > 0;
  const hasReq = krocTextLength(o.requirements) > 0;
  const firstName = o.contactName.split(/[\s·,]+/)[0] || "us";
  const hasContact = !!(o.contactName || o.contactEmail || o.contactPhone);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <a
          href={d.allUrl || undefined}
          className="inline-flex items-center gap-1.5 text-[13.5px] text-brand-red-300 hover:underline"
        >
          <Icon className="h-3.5 w-3.5 rotate-90" id="#i-chev" /> Return to all opportunities
        </a>
        <ShareLinks title={o.title} label="Share Opportunity" />
      </div>

      <div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-brand-red-300 lg:mb-2.5 lg:text-[12px]">
        Volunteer Opportunity
      </div>
      <h1 className="mb-3.5 text-[27px] leading-[1.15] text-content lg:mb-4 lg:text-heading-lg">
        {o.title}
      </h1>

      <div className="relative aspect-16/7 w-full overflow-hidden rounded-card bg-surface-muted">
        {o.hero && (
          <picture>
            {preDesigned && <source media="(max-width: 1023px)" srcSet={o.heroMobile} />}
            <img src={o.hero} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </picture>
        )}
      </div>

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[320px_1fr] lg:gap-12 lg:rounded-card lg:bg-surface lg:px-12 lg:py-10">
        <aside className="rounded-card bg-surface p-[22px] lg:rounded-none lg:bg-transparent lg:p-0">
          {!!range && (
            <VolunteerFact label="Date Range">
              <div className="text-[15px] leading-[1.45] text-content lg:text-[16px]">{range}</div>
            </VolunteerFact>
          )}

          {o.shifts.length > 0 && (
            <VolunteerFact label="Shifts">
              {o.shifts.map((s, i) => (
                <div
                  key={s.label + i}
                  className="flex justify-between gap-3 border-b border-black/5 py-[5px] text-[14px]"
                >
                  <span className="text-content">{s.label}</span>
                  <span className="text-right text-content-muted">{s.time}</span>
                </div>
              ))}
            </VolunteerFact>
          )}

          {!!o.location && (
            <VolunteerFact label="Location">
              <div className="text-[15px] text-content">{o.location}</div>
            </VolunteerFact>
          )}

          {o.trainings.length > 0 && (
            <VolunteerFact label="Required Trainings">
              <ul className="m-0 list-none p-0">
                {o.trainings.map((t, i) => (
                  <li key={t.name + i} className="mb-1 flex items-start gap-2 text-[14px]">
                    <Icon
                      className="mt-[3px] h-3.5 w-3.5 flex-none text-content-muted"
                      id="#i-lock"
                    />
                    {t.url ? (
                      <a
                        href={t.url}
                        className="text-secondary underline decoration-primary underline-offset-2"
                      >
                        {t.name}
                      </a>
                    ) : (
                      <span className="text-content">{t.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </VolunteerFact>
          )}

          <div className="border-t border-black/5 pt-4">
            {ended ? (
              <span className="btn btn-block cursor-default bg-surface-muted text-content-muted">
                This opportunity has ended
              </span>
            ) : (
              !!o.registerUrl && (
                <a href={o.registerUrl} className="btn btn-primary btn-block">
                  Sign Up to Volunteer
                </a>
              )
            )}
            {!!calendarUrl && (
              <a
                href={calendarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-info btn-sm btn-block mt-2"
              >
                <Icon className="h-3.5 w-3.5" id="#i-cal" /> Add to Calendar
              </a>
            )}
          </div>

          {hasContact && (
            <div className="mt-4 border-t border-black/5 pt-4">
              <div className="mb-1.5 text-[13px] text-content-muted">Questions?</div>
              {!!o.contactName && (
                <div className="mb-1 text-[14.5px] text-content">{o.contactName}</div>
              )}
              {!!o.contactEmail && (
                <a
                  href={"mailto:" + o.contactEmail}
                  className="mb-1 flex w-fit items-center gap-2 text-[13.5px] text-secondary underline decoration-primary underline-offset-2"
                >
                  <Icon className="h-3.5 w-3.5 text-brand-red-300" id="#i-mail" />
                  {"Email " + firstName}
                </a>
              )}
              {!!o.contactPhone && (
                <a
                  href={"tel:" + o.contactPhone.replace(/[^0-9+]/g, "")}
                  className="flex w-fit items-center gap-2 text-[13.5px] text-content-muted"
                >
                  <Icon className="h-3.5 w-3.5 text-brand-red-300" id="#i-phone" />
                  {o.contactPhone}
                </a>
              )}
            </div>
          )}
        </aside>

        <div className="mt-8 px-0.5 lg:mt-0 lg:px-0">
          <h2 className="mb-3 text-[22px] leading-[1.2] text-content lg:mb-3.5 lg:text-heading-sm">
            About this Opportunity
          </h2>
          {hasAbout && (
            <div
              className="kroc-prose text-[15px] leading-[1.65] text-content lg:leading-[1.7] [&_h4]:mb-2.5 [&_h4]:mt-6 [&_h4]:text-[17px]"
              dangerouslySetInnerHTML={aboutHtml}
            ></div>
          )}
          {hasReq && (
            <div className="mt-6 rounded-[14px] border border-[#ffe2e2] bg-[#FFF8F8] px-[18px] py-4 lg:px-[22px] lg:py-[18px]">
              <div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-brand-red-300">
                Role Requirements
              </div>
              <div
                className="kroc-prose text-[14.5px] leading-[1.75] text-content [&_ul]:m-0 [&_ul]:pl-[18px]"
                dangerouslySetInnerHTML={reqHtml}
              ></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Body copy typed in a Multi Line field: blank lines split paragraphs.
function VolunteerParagraphs(props) {
  const paras = krocVolText(props.text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paras.map((p, i) => (
    <p
      key={i}
      className="mb-3.5 whitespace-pre-line text-[14px] leading-[1.6] text-content last:mb-0 lg:text-[15px]"
    >
      {p}
    </p>
  ));
}

// The two editorial cards: photo + copy, the photo LEFT (Highlight) or RIGHT
// (Why Volunteer). Mobile: the Highlight photo sits on top, the Why photo
// under the copy (mobile design).
function VolunteerFeatureCard(props) {
  const c = props.card || {};
  if (!c.title && !c.body) {
    return null;
  }
  const right = props.photoSide === "right";
  return (
    <div
      id={props.id}
      className={cx(
        "grid scroll-mt-24 grid-cols-1 overflow-hidden rounded-card bg-surface",
        right ? "lg:grid-cols-[7fr_5fr]" : "lg:grid-cols-[5fr_7fr]"
      )}
    >
      {!!c.image && (
        <div
          className={cx(
            "relative aspect-[3/2] bg-surface-muted lg:aspect-auto",
            right ? "order-last" : "",
            right ? "lg:min-h-[300px]" : "lg:min-h-[340px]"
          )}
        >
          <img src={c.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      )}
      <div className="px-5 pb-6 pt-5 lg:px-11 lg:py-10">
        {!!c.title && (
          <h2 className="mb-3 text-[22px] leading-[1.2] text-content lg:mb-3.5 lg:text-heading-md lg:leading-[1.25]">
            {c.title}
          </h2>
        )}
        <VolunteerParagraphs text={c.body} />
        {!!c.ctaLabel && (
          <a href={c.ctaUrl || undefined} className="btn btn-secondary mt-5">
            {c.ctaLabel}
          </a>
        )}
      </div>
    </div>
  );
}

function VolunteerIndex(props) {
  const d = props.data || {};
  const current = krocVolunteerCurrent([].concat(d.opportunities || []).map(krocVolunteerFromItem));
  return (
    <div>
      <HeroBlock data={d.hero} />
      <div id="volunteer-with-us" className="mt-9 scroll-mt-24 lg:mt-10">
        <VolunteerHead title="Volunteer With Us" />
        {current.length > 0 ? (
          <VolunteerCardRow items={current} />
        ) : (
          <div className="rounded-card bg-surface px-6 py-12 text-center text-[14.5px] text-content-muted">
            No volunteer opportunities are open right now. Check back soon.
          </div>
        )}
      </div>
      <div className="mt-9 lg:mt-10">
        <VolunteerFeatureCard id="featured-role" card={d.highlight} photoSide="left" />
      </div>
      <div className="mt-6 lg:mt-8">
        <VolunteerFeatureCard card={d.why} photoSide="right" />
      </div>
    </div>
  );
}
