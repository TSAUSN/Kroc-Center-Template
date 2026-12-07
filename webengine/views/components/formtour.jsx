// The Form Editor's guided tour (coach marks): a dimmed page with one part
// lit, and a card beside it saying what that part does. It plays by itself
// the first time someone opens a form in the editor (remembered per browser,
// localStorage "kroc-tour:form-editor"), and the Tour button in the top bar
// plays it again.
//
// Not loaded by the loader: the form_editor page view pulls it into its own
// script with a Parsley include, after admintools.jsx, so visitors' pages
// never carry it. Uses cx and Icon (shared.jsx).
//
// KrocTour is not tied to the Form Editor, so another tool (the Navigation
// Editor) can reuse it with its own steps. A step is:
//   target  CSS selector of the part to light (none: a card in the middle)
//   title, body  body may be a function of ctx
//   when(ctx)    leave the step out (checked once, when the tour opens)
//   before(ctx)  put the editor in the state the step shows (a tab, a mode,
//                a selected field). Only view state: a step never changes
//                the form, so the tour can't leave unsaved changes behind.
//   scroll: false  for parts that never scroll (the sticky top bar)
// The editor marks its parts with data-tour="…" attributes.
//
// While it runs, clicks on the page are caught (the editor can't be changed
// under the card), Esc closes it, ← / → step through, and focus stays in the
// card.

const KROC_TOUR_W = 340;
const KROC_TOUR_PAD = 6; // light around the target
const KROC_TOUR_GAP = 14; // between the light and the card
const KROC_TOUR_TOP = 56; // the editor's sticky top bar

function krocTourSeen(id) {
  try {
    return window.localStorage.getItem("kroc-tour:" + id) === "done";
  } catch (e) {
    return true; // storage blocked: don't replay it on every visit
  }
}

function krocTourMark(id) {
  try {
    window.localStorage.setItem("kroc-tour:" + id, "done");
  } catch (e) {
    // storage blocked: nothing to remember it in
  }
}

// Scroll a target into view unless it's already wholly visible below the
// sticky bar. Tall targets land just under the bars, others in the middle.
function krocTourScrollTo(el) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  if (r.top >= KROC_TOUR_TOP && r.bottom <= vh - 16) {
    return;
  }
  const room = vh - 130;
  const y =
    r.height > room - 160
      ? r.top + window.scrollY - 120
      : r.top + window.scrollY - Math.max(120, (vh - r.height) / 2);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: Math.max(0, y), behavior: still ? "auto" : "smooth" });
}

// Where the card goes: the preferred side if it fits, else below, above,
// right, left; failing all, over the bottom of the screen.
function krocTourPlace(rect, popH, vw, vh, prefer) {
  const w = Math.min(KROC_TOUR_W, vw - 24);
  const clampX = (x) => Math.min(Math.max(x, 12), vw - w - 12);
  const clampY = (y) => Math.min(Math.max(y, 12), vh - popH - 12);
  if (!rect) {
    return { left: (vw - w) / 2, top: clampY((vh - popH) / 2), w };
  }
  const box = {
    top: Math.max(rect.top - KROC_TOUR_PAD, 8),
    bottom: Math.min(rect.top + rect.height + KROC_TOUR_PAD, vh - 8),
    left: Math.max(rect.left - KROC_TOUR_PAD, 8),
    right: Math.min(rect.left + rect.width + KROC_TOUR_PAD, vw - 8)
  };
  const mid = (box.left + box.right) / 2;
  const fits = {
    bottom: vh - box.bottom - KROC_TOUR_GAP >= popH + 12,
    top: box.top - KROC_TOUR_GAP >= popH + 12,
    right: vw - box.right - KROC_TOUR_GAP >= w + 12,
    left: box.left - KROC_TOUR_GAP >= w + 12
  };
  const at = {
    bottom: { top: box.bottom + KROC_TOUR_GAP, left: clampX(mid - w / 2) },
    top: { top: box.top - KROC_TOUR_GAP - popH, left: clampX(mid - w / 2) },
    right: { top: clampY(box.top), left: box.right + KROC_TOUR_GAP },
    left: { top: clampY(box.top), left: box.left - KROC_TOUR_GAP - w }
  };
  const side = [prefer, "bottom", "top", "right", "left"].find((s) => s && fits[s]);
  const pos = side ? at[side] : { top: vh - popH - 16, left: clampX(mid - w / 2) };
  return Object.assign({ w }, pos);
}

function KrocTour({ id, steps, ctx, onClose }) {
  const [list] = React.useState(() => steps.filter((s) => !s.when || s.when(ctx)));
  const [i, setI] = React.useState(0);
  const [geo, setGeo] = React.useState(null);
  const popRef = React.useRef(null);
  const step = list[i];
  const last = i === list.length - 1;

  const close = () => {
    krocTourMark(id);
    onClose();
  };
  const go = (d) => setI((n) => Math.min(Math.max(n + d, 0), list.length - 1));

  // Set the editor up for the step, then bring its target into view (it may
  // take a frame or two to appear after a tab or panel change).
  React.useEffect(() => {
    if (step.before) {
      step.before(ctx);
    }
    let tries = 0;
    let raf = 0;
    const find = () => {
      const el = step.target ? document.querySelector(step.target) : null;
      if (el) {
        if (step.scroll !== false) {
          krocTourScrollTo(el);
        }
      } else if (step.target && tries++ < 30) {
        raf = requestAnimationFrame(find);
      }
    };
    raf = requestAnimationFrame(find);
    if (popRef.current) {
      popRef.current.focus();
    }
    return () => cancelAnimationFrame(raf);
  }, [i]);

  // Follow the target every frame: smooth scrolling, sticky bars, a panel
  // that grows. State changes only when a number does.
  React.useEffect(() => {
    let raf = 0;
    let seen = "";
    const tick = () => {
      const el = step.target ? document.querySelector(step.target) : null;
      const r = el ? el.getBoundingClientRect() : null;
      const next = {
        rect:
          r && r.width > 0 && r.height > 0
            ? {
                top: Math.round(r.top),
                left: Math.round(r.left),
                width: Math.round(r.width),
                height: Math.round(r.height)
              }
            : null,
        popH: popRef.current ? popRef.current.offsetHeight : 0,
        vw: window.innerWidth,
        vh: window.innerHeight
      };
      const key = JSON.stringify(next);
      if (key !== seen) {
        seen = key;
        setGeo(next);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [i]);

  // Keys: capture phase, so the editor's own Esc (deselect) doesn't also run.
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        close();
      } else if (e.key === "ArrowRight" && !e.altKey) {
        e.preventDefault();
        if (last) {
          close();
        } else {
          go(1);
        }
      } else if (e.key === "ArrowLeft" && !e.altKey) {
        e.preventDefault();
        go(-1);
      } else if (e.key === "Tab" && popRef.current) {
        // keep focus in the card
        const f = Array.from(popRef.current.querySelectorAll("button"));
        if (!f.length) {
          return;
        }
        const at = f.indexOf(document.activeElement);
        if (e.shiftKey && at <= 0) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && at === f.length - 1) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [i, last]);

  const rect = geo && geo.rect;
  const place = geo ? krocTourPlace(rect, geo.popH, geo.vw, geo.vh, step.side) : null;
  const shade = "rgba(15, 23, 42, 0.55)";
  const lightStyle = rect
    ? {
        top: rect.top - KROC_TOUR_PAD,
        left: rect.left - KROC_TOUR_PAD,
        width: rect.width + KROC_TOUR_PAD * 2,
        height: rect.height + KROC_TOUR_PAD * 2,
        boxShadow: "0 0 0 9999px " + shade
      }
    : { inset: 0, background: shade };
  const cardStyle = place
    ? {
        top: place.top,
        left: place.left,
        width: place.w,
        visibility: geo.popH ? "visible" : "hidden"
      }
    : { visibility: "hidden" };
  const body = typeof step.body === "function" ? step.body(ctx) : step.body;
  const titleId = "kroc-tour-title-" + id;

  return ReactDOM.createPortal(
    <React.Fragment>
      {/* catches clicks: the editor can't change under the card */}
      <div className="fixed inset-0 z-[1000]" aria-hidden="true" />
      <div
        className={cx(
          "pointer-events-none fixed z-[1001]",
          rect && "rounded-xl ring-2 ring-white/80"
        )}
        style={lightStyle}
        aria-hidden="true"
      />
      <div
        ref={popRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="fixed z-[1002] rounded-2xl bg-surface p-5 text-content shadow-[0_20px_60px_rgba(0,0,0,0.3)] outline-none"
        style={cardStyle}
      >
        <div className="flex items-center gap-3">
          <p className="text-[11px] font-bold tracking-[0.06em] text-content-muted uppercase">
            {i + 1} of {list.length}
          </p>
          <button
            type="button"
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-content-muted hover:bg-surface-muted hover:text-content"
            aria-label="Close the tour"
            onClick={close}
          >
            <Icon className="h-3 w-3" id="#i-close" />
          </button>
        </div>
        <h2 id={titleId} className="mt-1 text-[17px] leading-snug font-bold">
          {step.title}
        </h2>
        <div className="mt-2 space-y-2 text-[13.5px] leading-[1.55] text-content-muted [&_b]:font-semibold [&_b]:text-content">
          {body}
        </div>
        <div className="mt-4 flex gap-1" aria-hidden="true">
          {list.map((s, n) => (
            <span
              key={n}
              className={cx("h-1 flex-1 rounded-full", n <= i ? "bg-secondary" : "bg-[#e3e3e8]")}
            />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          {!last && (
            <button
              type="button"
              className="text-[12.5px] font-semibold text-content-muted underline hover:text-content"
              onClick={close}
            >
              Skip tour
            </button>
          )}
          <span className="ml-auto" />
          {i > 0 && (
            <button
              type="button"
              className="btn btn-sm border-[#d5d5dc] bg-surface text-content hover:bg-surface-muted"
              onClick={() => go(-1)}
            >
              Back
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => (last ? close() : go(1))}
          >
            {last ? "Done" : i === 0 ? "Show me" : "Next"}
          </button>
        </div>
      </div>
    </React.Fragment>,
    document.body
  );
}

// ── The Form Editor's steps ─────────────────────────────────────────────
// ctx (from the editor): embedded, hasFields, tab(id), mode("edit"|"try"),
// select(first: boolean) — selects the first field, or none.
const KROC_FORM_TOUR = [
  {
    title: "Welcome to the Form Editor",
    body: (
      <React.Fragment>
        <p>
          This is where the site’s forms are made: contact forms, bookings, requests. Here’s a
          one-minute look around.
        </p>
        <p>
          Use the buttons or the ← → keys. <b>Tour</b>, at the top, plays this again.
        </p>
      </React.Fragment>
    ),
    before: (c) => {
      c.tab("form");
      c.mode("edit");
      c.select(false);
      window.scrollTo(0, 0);
    }
  },
  {
    target: '[data-tour="forms"]',
    scroll: false,
    title: "Your forms",
    body: (
      <p>
        The form you’re working on. Click its name to switch to another form, start a{" "}
        <b>New form</b>, or <b>Duplicate</b> this one.
      </p>
    )
  },
  {
    target: '[data-tour="tabs"]',
    scroll: false,
    title: "Build, History, Submissions",
    body: (
      <React.Fragment>
        <p>
          <b>Build</b> is where you make the form.
        </p>
        <p>
          <b>History</b> keeps every saved version: look back, compare, or bring one back.
        </p>
        <p>
          <b>Submissions</b> lists what people sent, with a CSV download.
        </p>
      </React.Fragment>
    )
  },
  {
    target: '[data-tour="how-made"]',
    title: "Built here or Embedded",
    body: (
      <React.Fragment>
        <p>
          <b>Built here</b>: you add the fields, and entries arrive in Submissions.
        </p>
        <p>
          <b>Embedded</b>: shows a form made in another service, such as Wufoo, Jotform or Google
          Forms. Its entries stay in that service.
        </p>
        <p>Switch any time: the fields you built are kept.</p>
      </React.Fragment>
    )
  },
  {
    target: '[data-tour="palette"]',
    when: (c) => !c.embedded,
    side: "right",
    title: "Add fields",
    body: (
      <React.Fragment>
        <p>Drag a field onto the form, or click it to add it below the selected field.</p>
        <p>
          <b>Hidden value</b> sends something with every entry that visitors never see, such as
          which page the form was on.
        </p>
      </React.Fragment>
    ),
    before: (c) => c.select(false)
  },
  {
    target: '[data-tour="canvas"]',
    when: (c) => !c.embedded,
    title: "The form, as visitors see it",
    body: (
      <React.Fragment>
        <p>Click any field, the heading, the introduction or the button to change it.</p>
        <p>Drag a field to move it: a red line shows where it will land.</p>
      </React.Fragment>
    ),
    before: (c) => c.select(false)
  },
  {
    target: "[data-tour-row]",
    when: (c) => !c.embedded && c.hasFields,
    title: "Rows and columns",
    body: (
      <React.Fragment>
        <p>
          Point at a row to see its tools: the handle on the left drags the whole row, <b>1</b> and{" "}
          <b>2</b> set one or two columns, and <b>×</b> removes it.
        </p>
        <p>
          <b>+ Row</b> and <b>+ Two columns</b> under it add a row. On phones, two columns stack
          into one.
        </p>
      </React.Fragment>
    ),
    before: (c) => c.select(false)
  },
  {
    target: '[data-tour="field-panel"]',
    when: (c) => !c.embedded && c.hasFields,
    side: "left",
    title: "Field settings",
    body: (
      <React.Fragment>
        <p>
          Clicking a field opens its settings here: label, options, placeholder, help text,{" "}
          <b>Required</b>, and the type.
        </p>
        <p>
          <b>Duplicate</b> and <b>Remove</b> are here too. A removal can be undone for a few
          seconds.
        </p>
      </React.Fragment>
    ),
    before: (c) => c.select(true)
  },
  {
    target: '[data-tour="form-panel"]',
    side: "left",
    title: "Form settings",
    body: (c) =>
      c.embedded ? (
        <React.Fragment>
          <p>
            Paste the other service’s form link or embed code here. The editor says which service it
            found.
          </p>
          <p>The heading and introduction still show above the form.</p>
        </React.Fragment>
      ) : (
        <React.Fragment>
          <p>
            With no field selected (click an empty spot, or press Esc), this panel shows the form’s
            own settings: its name, heading, introduction and button.
          </p>
          <p>
            Also what happens after sending (a message or another page), and who gets an email for
            each entry.
          </p>
        </React.Fragment>
      ),
    before: (c) => c.select(false)
  },
  {
    target: '[data-tour="mode"]',
    when: (c) => !c.embedded,
    title: "Try it out",
    body: (
      <p>
        <b>Preview</b> lets you fill the form in as a visitor would, with your unsaved changes.
        Sending it there only checks the fields: nothing is stored or emailed.
      </p>
    )
  },
  {
    target: '[data-tour="save"]',
    scroll: false,
    title: "Save and publish",
    body: (
      <React.Fragment>
        <p>
          The dot shows where you are: <b>amber</b> unsaved changes, <b>grey</b> saved but not live,{" "}
          <b>green</b> live.
        </p>
        <p>
          <b>Save draft</b> (Ctrl/⌘ + S) keeps a new version; the stage site shows it right away.{" "}
          <b>Publish</b> puts it on the live site, after you confirm.
        </p>
      </React.Fragment>
    )
  },
  {
    title: "You’re all set",
    body: (
      <React.Fragment>
        <p>
          To put a form on a page, add the <b>Custom Forms</b> block to the page in Freestyle and
          pick the form.
        </p>
        <p>Every page that uses a form shows the same one, so a change here reaches all of them.</p>
      </React.Fragment>
    )
  }
];
