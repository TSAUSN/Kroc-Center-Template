const HEADER_DATA = {
  logo: "{{!globals.logo.getImage()}}".trim(),
  region: "{{!globals.facility_name}}".trim() || "KROC Center",
  regionShort: "{{!globals.facility_name}}".trim() || "KROC Center",
  generalHours: "{{!globals.general_hours}}".trim(),
  phone: "{{!globals.phone}}".trim(),
  utilityLinks: [
    { label: "Careers", href: "/careers/" },
    { label: "Donate", href: "/give/" },
    { label: "Hours & Closures", href: "/hours/" }
  ],
  // utilityLinks, ctas and NAV_ITEMS are the DEFAULT header: shown until a
  // center saves its own in the Navigation Editor (KROC_SAVED_MENU below), and
  // the editor's starting point. The paths are the template's built pages
  // (2026-11-16), so they hold on every center. Events goes to the Events list
  // (2026-11-17); its category items stay "#" until [event_categories] exists.
  ctas: {
    member: { label: "Become a Member", href: "/membership/" },
    classes: { label: "Purchase Classes", href: "/categories-page/" }
  }
};

// static until wired to [program_categories]
const PROGRAM_CATEGORIES = [
  { label: "Aquatics", href: "#", icon: "#i-water" },
  { label: "Group Fitness", href: "#", icon: "#i-dumbbell" },
  { label: "Youth Programs", href: "#", icon: "#i-users" },
  { label: "Arts & Crafts", href: "#", icon: "#i-palette" },
  { label: "Music & Dance", href: "#", icon: "#i-music" },
  { label: "Sports & Rec", href: "#", icon: "#i-ball" },
  { label: "Health & Wellness", href: "#", icon: "#i-heart" },
  { label: "Aging Well (55+)", href: "#", icon: "#i-sun" }
];

// static until [event_categories] exists
const EVENT_CATEGORIES = [
  { label: "Community Events", icon: "#i-users" },
  { label: "Fundraisers", icon: "#i-heart" },
  { label: "Holiday & Seasonal", icon: "#i-gift" },
  { label: "Performances", icon: "#i-ticket" },
  { label: "Workshops", icon: "#i-book" },
  { label: "Sports Tournaments", icon: "#i-trophy" },
  { label: "Family Days", icon: "#i-star" },
  { label: "Special Events", icon: "#i-cal" }
];

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about-us/" },
  { label: "Membership", href: "/membership/" },
  {
    label: "Classes",
    href: "/categories-page/",
    mega: {
      index: { label: "All Classes", href: "/categories-page/" },
      items: PROGRAM_CATEGORIES
    }
  },
  {
    label: "Events",
    href: "/events/",
    mega: {
      index: { label: "All Events", href: "/events/" },
      items: EVENT_CATEGORIES
    }
  },
  { label: "Rentals", href: "/rentals/" },
  { label: "Church", href: "/church/" }
];

// ── The editable header (Navigation Editor page, /nav-editor/) ───────────
// The editor saves the header as JSON on its own page item: the single-page
// model [nav_editor], field menu_json. Stage renders the latest saved version,
// the live domain the published one. Shape (version 1):
//   items:   [{ label, url, page, showFrom?, showUntil?,
//               indexLabel?, children?: [{ label, url, page, icon, showFrom?, showUntil? }] }]
//   utility: [{ label, url, page, mobile? }]   (mobile: the one link in the mobile top bar)
//   ctas:    [{ label, url, page }, { label, url, page }]  (navy, red; empty label = hidden)
// page is the linked page's ZUID (null for a typed URL); url is that page's
// path when it was saved. showFrom / showUntil ("YYYY-MM-DD", inclusive) make
// an item seasonal. A missing key falls back to the hardcoded values above,
// so a center without a saved menu renders exactly as before.
// The loader prints the saved JSON raw into <script id="kroc-saved-menu">
// (application/json, inert) and this reads its text. Printed into a JS string
// with escapeForJs it broke on a typed double quote: AGENTS.md §3 "Escaping:
// backslashes". The editor stores quotes, backslashes and less-than signs as
// unicode escapes (krocStoredJson in admintools.jsx).
const KROC_SAVED_MENU = (() => {
  const tag = document.getElementById("kroc-saved-menu");
  const raw = tag ? tag.textContent.trim() : "";
  try {
    const menu = raw ? JSON.parse(raw) : null;
    return menu && Array.isArray(menu.items) ? menu : null;
  } catch (e) {
    console.warn("[header] saved menu is not valid JSON; using the default menu");
    return null;
  }
})();

// Today as "YYYY-MM-DD" on the visitor's clock (seasonal items).
function krocMenuToday() {
  const t = new Date();
  return (
    t.getFullYear() +
    "-" +
    String(t.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(t.getDate()).padStart(2, "0")
  );
}

function krocMenuShows(n, today) {
  return !(n.showFrom && today < n.showFrom) && !(n.showUntil && today > n.showUntil);
}

// The saved menu -> NAV_ITEMS' shape, without the seasonal items that are
// out of their dates today.
function krocNavFromMenu(menu, today = krocMenuToday()) {
  const items = (menu && Array.isArray(menu.items) && menu.items) || [];
  return items
    .filter((n) => krocMenuShows(n, today))
    .map((n) => {
      const href = n.url || "#";
      const children = (Array.isArray(n.children) ? n.children : []).filter((c) =>
        krocMenuShows(c, today)
      );
      if (!Array.isArray(n.children) || !n.children.length) {
        return { label: n.label, href };
      }
      return {
        label: n.label,
        href,
        mega: {
          index: { label: n.indexLabel || "All " + n.label, href },
          items: children.map((c) => ({
            label: c.label,
            href: c.url || "#",
            icon: c.icon || "#i-arrowur"
          }))
        }
      };
    });
}

// Everything the header draws from the menu, with the hardcoded fallbacks.
function krocHeaderFromMenu(menu, today = krocMenuToday()) {
  const utility =
    menu && Array.isArray(menu.utility)
      ? menu.utility.map((u) => ({ label: u.label, href: u.url || "#", mobile: !!u.mobile }))
      : HEADER_DATA.utilityLinks.map((u) => ({
          label: u.label,
          href: u.href,
          mobile: u.href === "/hours/"
        }));
  const ctas =
    menu && Array.isArray(menu.ctas)
      ? [0, 1].map((i) => {
          const c = menu.ctas[i] || {};
          return { label: (c.label || "").trim(), href: c.url || "#" };
        })
      : [HEADER_DATA.ctas.member, HEADER_DATA.ctas.classes];
  return {
    nav: menu ? krocNavFromMenu(menu, today) : NAV_ITEMS,
    utilityLinks: utility,
    mobileLink: utility.find((u) => u.mobile) || null,
    ctas
  };
}

// Mobile logo: shrinks inside its min-w-0 link rather than pushing the menu
// button off a 360-390px screen. Inline, not classes, so the header works with
// a live stylesheet built before these classes existed.
const KROC_LOGO_FIT = { maxWidth: "100%", objectPosition: "left center" };

// The editor's mobile preview loads a site page in an iframe; that page's
// header then shows the editor's draft (window.krocNavDraft on the parent,
// same origin only: a cross-origin parent throws and is ignored).
function useKrocNavDraft() {
  const parentWin = () => {
    try {
      return window.parent !== window && window.parent.krocNavDraft !== undefined
        ? window.parent
        : null;
    } catch (e) {
      return null;
    }
  };
  const [draft, setDraft] = React.useState(() => {
    const w = parentWin();
    return w ? w.krocNavDraft : null;
  });
  React.useEffect(() => {
    const w = parentWin();
    if (!w) {
      return undefined;
    }
    const on = () => setDraft(w.krocNavDraft);
    w.addEventListener("kroc-nav-draft", on);
    return () => w.removeEventListener("kroc-nav-draft", on);
  }, []);
  return draft;
}

// menu: optional, the editor's desktop preview passes its draft. The site
// renders <SiteHeader/> with no props and shows the saved menu.
function SiteHeader({ menu } = {}) {
  const draft = useKrocNavDraft();
  const h = krocHeaderFromMenu(menu || draft || KROC_SAVED_MENU);
  const NAV = h.nav;
  const [cta1, cta2] = h.ctas;
  const d = HEADER_DATA;
  const [open, setOpen] = React.useState(false);
  const [openMega, setOpenMega] = React.useState(null);
  const [openSub, setOpenSub] = React.useState(null);
  const headerRef = React.useRef(null);

  React.useEffect(() => {
    if (!openMega) {
      return;
    }
    const onDoc = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setOpenMega(null);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpenMega(null);
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMega]);

  const mega = NAV.find((n) => n.label === openMega && n.mega);

  return (
    <React.Fragment>
      {/* ─── DESKTOP ──────────────────────────────────────────────────────── */}
      <header
        ref={headerRef}
        className="relative z-40 mx-4 hidden flex-col rounded-b-card bg-surface shadow-[0_6px_24px_rgba(0,0,0,0.06)] lg:flex"
      >
        {/* utility bar */}
        <div className="flex items-center justify-between gap-6 px-6 py-2 text-body-sm text-content-muted">
          <span className="flex items-center gap-2">
            <Icon className="h-3.5 w-3.5 text-primary" id="#i-pin" />
            {d.region}
          </span>
          <nav className="flex items-center gap-2.5">
            {h.utilityLinks.map((link, i) => (
              <React.Fragment key={link.label}>
                {i > 0 && <span className="text-[#c8c8cf]">|</span>}
                <a
                  href={link.href}
                  className="underline decoration-primary underline-offset-2 hover:text-content"
                >
                  {link.label}
                </a>
              </React.Fragment>
            ))}
          </nav>
        </div>
        {/* main bar (mega panel anchors to this) */}
        <div className="relative flex items-center gap-6 border-t border-[#eee] px-6 py-3">
          <a href="/" className="flex-none" aria-label={SITE_NAME}>
            {d.logo ? (
              <img src={d.logo} alt={SITE_NAME} className="h-12 w-auto" />
            ) : (
              <span className="text-title-xl font-bold tracking-tight text-primary">
                {SITE_NAME}
              </span>
            )}
          </a>
          <nav className="flex flex-1 items-center gap-[22px] text-body-md text-content">
            {NAV.map((item) => {
              const isOpen = openMega === item.label;
              if (item.mega) {
                return (
                  <a
                    key={item.label}
                    role="button"
                    aria-haspopup="true"
                    aria-expanded={isOpen}
                    className={cx(
                      "inline-flex cursor-pointer items-center gap-1 py-1.5",
                      isOpen ? "text-primary" : "hover:text-primary"
                    )}
                    onClick={() => setOpenMega(isOpen ? null : item.label)}
                  >
                    {item.label}
                    <Icon
                      className={cx(
                        "h-2.5 w-2.5 transition-transform duration-200",
                        isOpen ? "rotate-180 text-primary" : "text-content-muted"
                      )}
                      id="#i-chev"
                    />
                  </a>
                );
              }
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className={cx(
                    "py-1.5",
                    isActive(item.href)
                      ? "relative text-primary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-primary"
                      : "hover:text-primary"
                  )}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
          <div className="flex items-center gap-2.5">
            {cta1.label && (
              <a href={cta1.href} className="btn btn-info btn-sm">
                {cta1.label}
              </a>
            )}
            {cta2.label && (
              <a href={cta2.href} className="btn btn-primary btn-sm">
                {cta2.label}
              </a>
            )}
          </div>

          {/* mega panel (NAV-2) */}
          {mega && (
            <div
              className="absolute inset-x-2 top-[calc(100%+6px)] z-30 rounded-2xl bg-surface px-6 pb-6 pt-5 shadow-[0_24px_60px_rgba(0,0,0,0.18)]"
              role="region"
              aria-label={mega.label + " menu"}
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#ececec] pb-3">
                <span className="text-[15px] font-semibold text-content">{mega.label}</span>
                <a
                  href={mega.mega.index.href}
                  className="inline-flex items-center gap-1 text-[13.5px] font-medium text-primary hover:underline"
                >
                  {mega.mega.index.label} <Icon className="h-[15px] w-[15px]" id="#i-arrowur" />
                </a>
              </div>
              <div className="grid grid-cols-3 gap-x-6 gap-y-2">
                {mega.mega.items.map((it) => (
                  <a
                    key={it.label}
                    href={it.href || "#"}
                    className="flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-body-md text-content hover:bg-surface-muted"
                  >
                    <span className="inline-flex flex-none text-primary">
                      <Icon className="h-5 w-5" id={it.icon} />
                    </span>
                    <span>{it.label}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* ─── MOBILE: top bar ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 rounded-b-card bg-surface shadow-[0_6px_22px_rgba(0,0,0,0.07)] lg:hidden">
        <div className="flex items-center justify-between gap-2.5 border-b border-[#f0f0f2] px-[18px] py-1.5 text-[11px] text-content-muted">
          <span className="flex min-w-0 items-center gap-1.5">
            <Icon className="h-3 w-3 flex-none text-primary" id="#i-pin" />
            <span className="truncate">{d.regionShort}</span>
          </span>
          {h.mobileLink && (
            <a
              href={h.mobileLink.href}
              className="whitespace-nowrap underline decoration-primary underline-offset-2"
            >
              {h.mobileLink.label}
            </a>
          )}
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <a href="/" className="min-w-0 flex-shrink" aria-label={SITE_NAME}>
            {d.logo ? (
              <img
                src={d.logo}
                alt={SITE_NAME}
                className="h-9 w-auto object-contain"
                style={KROC_LOGO_FIT}
              />
            ) : (
              <span className="text-title-lg font-bold tracking-tight text-primary">
                {SITE_NAME}
              </span>
            )}
          </a>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-muted text-content"
              aria-label="Search"
            >
              <Icon className="h-5 w-5" id="#i-search" />
            </button>
            {cta1.label && (
              <a
                href={cta1.href}
                className="btn btn-primary inline-flex h-[42px] rounded-full px-4 text-[13.5px]"
              >
                {cta1.label}
              </a>
            )}
            <button
              type="button"
              className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-muted text-content"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Icon className="h-5 w-5" id="#i-menu" />
            </button>
          </div>
        </div>
      </header>

      {/* ─── MOBILE: scrim + slide-up nav drawer (React-driven) ──────────── */}
      <div
        className={cx(
          "fixed inset-0 z-[90] bg-[rgba(18,18,18,0.55)] transition-opacity duration-300 lg:hidden",
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setOpen(false)}
      ></div>
      <aside
        className={cx(
          "fixed inset-x-0 bottom-0 z-[95] flex h-[86%] flex-col overflow-hidden rounded-t-3xl bg-surface shadow-[0_0_24px_rgba(28,27,31,0.18)] transition-transform duration-300 lg:hidden",
          open ? "translate-y-0" : "translate-y-full"
        )}
      >
        <div className="flex justify-center py-3">
          <span className="h-[5px] w-11 rounded-full bg-[rgba(28,27,31,0.28)]"></span>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-7">
          <div className="flex items-center justify-between py-2">
            {d.logo ? (
              <img src={d.logo} alt={SITE_NAME} className="h-9 w-auto" />
            ) : (
              <span className="text-title-lg font-bold tracking-tight text-primary">
                {SITE_NAME}
              </span>
            )}
            <button
              type="button"
              className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-muted text-content"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <Icon className="h-[18px] w-[18px]" id="#i-close" />
            </button>
          </div>
          <ul className="mt-2">
            {NAV.map((item) => {
              const subOpen = openSub === item.label;
              return (
                <li key={item.label} className="border-b border-[#f0f0f2]">
                  {item.mega ? (
                    <React.Fragment>
                      <a
                        role="button"
                        aria-expanded={subOpen}
                        className={cx(
                          "flex cursor-pointer items-center justify-between py-4 text-[19px]",
                          subOpen ? "text-primary" : "text-content"
                        )}
                        onClick={() => setOpenSub(subOpen ? null : item.label)}
                      >
                        {item.label}
                        <Icon
                          className={cx(
                            "h-[18px] w-[18px] transition-transform duration-200",
                            subOpen ? "rotate-180 text-primary" : "text-[#b6b6bb]"
                          )}
                          id="#i-chev"
                        />
                      </a>
                      {subOpen && (
                        <div className="pb-3">
                          <a
                            href={item.mega.index.href}
                            className="flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-body-md text-primary"
                            onClick={() => setOpen(false)}
                          >
                            {item.mega.index.label} <Icon className="h-3.5 w-3.5" id="#i-arrowur" />
                          </a>
                          {item.mega.items.map((it) => (
                            <a
                              key={it.label}
                              href={it.href || "#"}
                              className="flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-body-md text-content"
                              onClick={() => setOpen(false)}
                            >
                              <span className="inline-flex flex-none text-primary">
                                <Icon className="h-5 w-5" id={it.icon} />
                              </span>
                              {it.label}
                            </a>
                          ))}
                        </div>
                      )}
                    </React.Fragment>
                  ) : (
                    <a
                      href={item.href}
                      className={cx(
                        "flex items-center justify-between py-4 text-[19px]",
                        isActive(item.href) ? "text-primary" : "text-content"
                      )}
                      onClick={() => setOpen(false)}
                    >
                      {item.label}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          {(cta1.label || cta2.label) && (
            <div className={cx("mt-4 grid gap-2.5", cta1.label && cta2.label ? "grid-cols-2" : "")}>
              {cta1.label && (
                <a href={cta1.href} className="btn btn-info">
                  {cta1.label}
                </a>
              )}
              {cta2.label && (
                <a href={cta2.href} className="btn btn-primary">
                  {cta2.label}
                </a>
              )}
            </div>
          )}
          <div className="mt-4 flex items-center gap-4 border-t border-[#f0f0f2] pt-4 text-content">
            <SocialLinks iconClass="h-5 w-5" />
          </div>
        </div>
      </aside>
    </React.Fragment>
  );
}
