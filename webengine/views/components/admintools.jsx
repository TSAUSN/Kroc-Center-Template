// Shared by the instance's editing tools (the Navigation Editor and Form Editor
// pages): Zesty sign-in, API calls and small UI pieces. Not loaded by the
// loader: each tool's page view pulls it into its own script with a Parsley
// include, so visitors' pages never carry it.
//
// Sign-in: Zesty sets its APP_SID login cookie on .zesty.io, and Zesty's APIs
// accept browser calls from any https://*.zesty.io page, so the tools work on
// the instance's webengine.zesty.io domains (not on a custom domain). Every
// call goes to Zesty with the visitor's own session and permissions; nothing
// here is secret. Any script on these pages can read the session, which is why
// the loader pins React and Babel with integrity hashes.

const LOGIN_URL = "https://www.zesty.io/login/";
const TIMEOUT_MS = 20000;

// ── Zesty session + API ────────────────────────────────────────────────
class AuthError extends Error {}
const readSid = () => {
  const c = document.cookie.split("; ").find((x) => x.startsWith("APP_SID="));
  return c ? c.slice(8) : "";
};

async function zfetch(url, method = "GET", body) {
  const sid = readSid();
  if (!sid) {
    throw new AuthError("You are not signed in to Zesty.");
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const headers = { Authorization: "Bearer " + sid };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal
    });
    if (res.status === 401) {
      throw new AuthError("Your Zesty session has expired. Sign in again, then try again.");
    }
    if (res.status === 403) {
      throw new Error("Your Zesty role doesn’t allow this (" + method + ").");
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const why = json.error || json.message || "";
      throw new Error("Zesty refused the request (" + res.status + ")" + (why ? ": " + why : "."));
    }
    return json.data;
  } catch (e) {
    if (e.name === "AbortError") {
      throw new Error("Zesty did not answer in time. Try again.");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// The webengine host starts with the instance's randomHashID; ?instance=8-… overrides.
function hostHash() {
  const m = location.hostname.match(/^([a-z0-9]+)(-dev)?\.webengine\.zesty\.io$/);
  return m ? m[1] : null;
}

async function loadSession() {
  if (!/\.zesty\.io$/.test(location.hostname)) {
    return { phase: "wrong-host" };
  }
  if (!readSid()) {
    return { phase: "signin" };
  }
  // One retry: a dropped request (seen once on a first load) is not a signed-out user.
  const check = () =>
    fetch("https://auth.api.zesty.io/verify", {
      headers: { Authorization: "Bearer " + readSid() }
    }).catch(() => null);
  const verify = (await check()) || (await check());
  if (!verify || !verify.ok) {
    return { phase: "signin" };
  }
  const userZuid = ((await verify.json()).meta || {}).userZuid;
  const [user, instances] = await Promise.all([
    zfetch("https://accounts.api.zesty.io/v1/users/" + userZuid),
    zfetch("https://accounts.api.zesty.io/v1/instances")
  ]);
  const wanted = new URLSearchParams(location.search).get("instance");
  const hash = hostHash();
  const instance = (instances || []).find((i) =>
    wanted ? i.ZUID === wanted : i.randomHashID === hash
  );
  if (!instance) {
    return { phase: "no-instance", user };
  }
  // Each Zesty call takes ~0.6 s, so the editor's first one runs alongside the role check.
  const modelsP = zfetch("https://" + instance.ZUID + ".api.zesty.io/v1/content/models");
  modelsP.catch(() => null);
  const roles = await zfetch(
    "https://accounts.api.zesty.io/v1/instances/" + instance.ZUID + "/users/roles"
  );
  const me = (roles || []).find((u) => u.ZUID === userZuid);
  if (!me || !me.role) {
    return { phase: "no-access", user, instance };
  }
  return { phase: "ready", user, instance, role: me.role.name, modelsP, users: roles || [] };
}

// JSON for a stored text field that the site prints raw into an
// application/json tag: form_json (views/-/block/custom_forms.html) and
// menu_json (the loader's kroc-saved-menu). A JS-string transport broke on a
// typed double quote (AGENTS.md §3 "Escaping: backslashes"). Raw printing
// collapses a doubled backslash, and a less-than sign could close the tag, so
// a quote or backslash inside a string and every less-than sign are written as
// their unicode escapes; JSON.parse reads back the same value. Built with
// String.fromCharCode(92), not typed: Parsley processes this file and
// collapses a doubled backslash in its source.
const KROC_BS = String.fromCharCode(92);
const KROC_STORED_ESCAPES = new RegExp(KROC_BS + KROC_BS + '(["' + KROC_BS + KROC_BS + "])", "g");
function krocStoredJson(value) {
  return JSON.stringify(value)
    .replace(KROC_STORED_ESCAPES, (m, c) => KROC_BS + (c === '"' ? "u0022" : "u005c"))
    .split("<")
    .join(KROC_BS + "u003c");
}

// Live = an active publishing record already in effect. Returns the highest such version.
function liveVersionOf(records) {
  const now = Date.now();
  const live = (records || []).filter((r) => {
    const active = r._active !== undefined ? r._active : r.active !== undefined ? r.active : true;
    const from = Date.parse(r.publishAt);
    const until = Date.parse(r.unpublishAt);
    return active && !(from > now) && !(until <= now);
  });
  return live.length ? Math.max(...live.map((r) => Number(r.version) || 0)) : null;
}

// ── Small UI pieces ────────────────────────────────────────────────────
function Card({ children, className }) {
  return (
    <div
      className={cx("rounded-card bg-surface p-5 shadow-[0_6px_24px_rgba(0,0,0,0.06)]", className)}
    >
      {children}
    </div>
  );
}

function Notice({ title, children, action }) {
  return (
    <div className="mx-auto mt-16 max-w-[560px] px-4">
      <Card>
        <h1 className="text-title-lg font-bold">{title}</h1>
        <div className="mt-2 text-body-md text-content-muted">{children}</div>
        {action && <div className="mt-5 flex flex-wrap gap-2.5">{action}</div>}
      </Card>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-content">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12.5px] text-content-muted">{hint}</span>}
    </label>
  );
}

function Badge({ tone, children }) {
  return (
    <span
      className={cx(
        "flex-none rounded-full px-2 text-[11.5px]",
        tone === "warn"
          ? "bg-[#ffebeb] text-primary-hover"
          : tone === "season"
            ? "bg-[#fff6e8] text-content"
            : "bg-surface-muted text-content-muted"
      )}
    >
      {children}
    </span>
  );
}

const inputCls =
  "w-full rounded-[10px] border border-[#d5d5dc] bg-surface px-3 py-2 text-body-md text-content focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20";
const neutralBtn =
  "btn btn-sm border-[#d5d5dc] bg-surface text-content hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40";

const moveIn = (list, from, to) => {
  if (to < 0 || to >= list.length || from === to) {
    return list;
  }
  const next = list.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
};

function RemoveButton({ label, onRemove, id }) {
  const [confirm, setConfirm] = React.useState(false);
  React.useEffect(() => setConfirm(false), [id]);
  return confirm ? (
    <span className="flex gap-2">
      <button type="button" className={neutralBtn} onClick={() => setConfirm(false)}>
        Keep
      </button>
      <button type="button" className="btn btn-primary btn-sm" onClick={onRemove}>
        {label}
      </button>
    </span>
  ) : (
    <button
      type="button"
      className="text-[13px] font-semibold text-primary-hover underline"
      onClick={() => setConfirm(true)}
    >
      Remove
    </button>
  );
}

// ── Sign-in gate ───────────────────────────────────────────────────────
function KrocAdminGate({ name, render }) {
  const [session, setSession] = React.useState(null);
  const [error, setError] = React.useState(null);
  const check = React.useCallback(() => {
    setSession(null);
    setError(null);
    loadSession().then(setSession, setError);
  }, []);
  React.useEffect(() => {
    check();
  }, [check]);

  const again = (
    <button type="button" className="btn btn-secondary" onClick={check}>
      Check again
    </button>
  );
  if (error) {
    return (
      <Notice title="Couldn’t check your Zesty session" action={again}>
        {error.message}
      </Notice>
    );
  }
  if (!session) {
    return <p className="px-6 py-10 text-content-muted">Checking your Zesty session…</p>;
  }
  switch (session.phase) {
    case "wrong-host":
      return (
        <Notice title="Open this on the Zesty domain">
          {name} uses your Zesty login, which only reaches pages on <b>*.zesty.io</b>. Open it from
          this site’s <b>webengine.zesty.io</b> address instead of {location.hostname}.
        </Notice>
      );
    case "signin":
      return (
        <Notice
          title="Sign in to Zesty"
          action={
            <React.Fragment>
              <a className="btn btn-primary" href={LOGIN_URL} target="_blank" rel="noopener">
                Sign in to Zesty
              </a>
              {again}
            </React.Fragment>
          }
        >
          {name} uses your Zesty account. Sign in in another tab, then come back and check again.
        </Notice>
      );
    case "no-instance":
      return (
        <Notice title="This site isn’t in your Zesty account" action={again}>
          Signed in as {session.user.email}, but none of your instances serves {location.hostname}.
        </Notice>
      );
    case "no-access":
      return (
        <Notice title="No access to this site" action={again}>
          Signed in as {session.user.email}, without a role on {session.instance.name}. Ask an owner
          to add you.
        </Notice>
      );
    default:
      return render(session);
  }
}

// Mounts a tool behind the sign-in gate. name: how the tool calls itself in
// the sign-in notices; render(session) draws the tool once signed in.
// ── Pages: every page item on the instance, and a picker for them ──────
// Used for links (Navigation Editor) and a form's "go to a page" (Form Editor).
async function loadPages(api, models) {
  const pageModels = models.filter((m) => m.type === "pageset" || m.type === "templateset");
  const lists = await Promise.all(
    pageModels.map((m) =>
      zfetch(api + "/content/models/" + m.ZUID + "/items")
        .then((items) => (items || []).map((it) => ({ it, model: m })))
        .catch(() => [])
    )
  );
  return lists
    .flat()
    .filter(({ it }) => it.web && it.web.path)
    .map(({ it, model }) => ({
      zuid: it.meta.ZUID,
      title: (it.web.metaLinkText || it.web.metaTitle || it.web.path).trim(),
      path: it.web.path,
      model: model.label
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

// `value` is the picked page's ZUID or its path. Focusing the search box lists
// every page; typing narrows the list by title or URL.
function PagePicker({ pages, value, onPick, missing }) {
  const [q, setQ] = React.useState("");
  const [open, setOpen] = React.useState(false);
  if (!pages) {
    return <p className="text-[13px] text-content-muted">Loading this site’s pages…</p>;
  }
  const current = value ? pages.find((p) => p.zuid === value || p.path === value) : null;
  const needle = q.trim().toLowerCase();
  const hits = needle
    ? pages.filter(
        (p) => p.title.toLowerCase().includes(needle) || p.path.toLowerCase().includes(needle)
      )
    : pages;
  return (
    <div>
      {current && (
        <div className="mb-2 flex items-center gap-2 rounded-[10px] bg-surface-muted px-3 py-2 text-[13px]">
          <Icon className="h-4 w-4 flex-none text-secondary" id="#i-doc" />
          <span className="font-semibold">{current.title}</span>
          <span className="truncate text-content-muted">{current.path}</span>
        </div>
      )}
      {value && !current && (
        <p className="mb-2 rounded-[10px] bg-[#ffebeb] px-3 py-2 text-[13px] text-primary-hover">
          {missing || "The linked page no longer exists. Pick another."}
        </p>
      )}
      <input
        className={inputCls}
        placeholder={current ? "Search to change the page" : "Search pages by title or URL"}
        value={q}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open && (
        <ul
          className="mt-1.5 max-h-[280px] overflow-auto rounded-[10px] border border-[#e3e3e8] bg-surface"
          onMouseDown={(e) => e.preventDefault()}
        >
          {!needle && (
            <li className="px-3 pt-2 pb-1 text-[11.5px] text-content-muted">
              {pages.length} pages · type to narrow
            </li>
          )}
          {hits.length === 0 && (
            <li className="px-3 py-2 text-[13px] text-content-muted">No page matches “{q}”.</li>
          )}
          {hits.map((p) => (
            <li key={p.zuid}>
              <button
                type="button"
                className={cx(
                  "block w-full px-3 py-1.5 text-left text-[13px] hover:bg-surface-muted",
                  current && current.zuid === p.zuid && "bg-[#eef3fb]"
                )}
                onClick={() => {
                  onPick(p);
                  setQ("");
                  setOpen(false);
                }}
              >
                <span className="block truncate font-semibold">{p.title}</span>
                <span className="flex gap-2 text-[12px] text-content-muted">
                  <span className="min-w-0 truncate">{p.path}</span>
                  <span className="ml-auto flex-none">{p.model}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function krocAdminMount(elementId, name, render) {
  // An editing tool, not a page for visitors or search engines.
  document.body.classList.add("bg-surface-muted");
  if (!document.querySelector('meta[name="robots"]')) {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
  }
  ReactDOM.createRoot(document.getElementById(elementId)).render(
    <KrocAdminGate name={name} render={render} />
  );
}
