// Custom forms — block: custom_forms. Each form is a variant; its fields live
// in form_json, written by the Form Editor page (views/form_editor):
//
//     Rows of one or two columns, each column a list of fields; read by
//     krocFormLayout. Shape (version 1):
//       { version: 1, rows: [ { columns: [ [field, …], [field, …]? ] } ] }
//       field: { type, label, name, placeholder?, help?, required?, options?: [..],
//                text? (paragraph), value? + param? (hidden) }
//     type: text email phone number date select textarea radio checkboxes
//     checkbox, or the no-input heading (label) and paragraph (text), or
//     hidden: sent with the entry, never shown. Its value is `value`, or the
//     page address's `param` query parameter when the visitor arrived with one
//     (?utm_source=newsletter). Its label is only the Submissions column title.
//
//     An EMBEDDED form (made in Wufoo, Jotform, Google Forms, …) adds
//       mode: "embed", embed: { url, height? }
//     and keeps its rows, so switching back to built restores them. See
//     KrocFormEmbed below.
//
// Design: Rentals "Facility Rental Interest Form" and Membership "cancel or
// hold" form (pages-new.jsx Field + kroc.css .kroc-input; mobile m-shared.jsx
// Field + .m-input + .m-panel). Field types follow schema-decisions §7.11
// (text · email · select · textarea) plus the designs' Phone, Number
// (Estimated Attendance) and Date (Birthdate).
//
// Submission: Zesty native. The form POSTs to the page it is on with `zlf`
// (= Form Name; the entry lands in the Manager's Leads app). Then it shows
// Success Message or goes to Redirect URL. A form with Email Submissions To
// also sends `zcf` (WebEngine emails the entry) and `email_override` (to those
// addresses, comma-joined: several work, tested 2026-12-03). WebEngine sends
// only to addresses on the instance's Safe Email Send To List and only once
// Settings > Contact Form has a Sending Email; the Form Editor keeps the safe
// list in step. Forwarding entries elsewhere is
// WebEngine's `_zesty_webhook` field; the meeting decided on ONE fixed webhook
// for every form, so when a target exists it belongs in Globals and gets added
// here as a hidden input (the per-form Submit URL was removed 2026-12-03).
//
// The 2026-11-23 prototype's two other ways to author a form (a Fields
// repeater; Form Field blocks on a Freestyle page) were removed on 2026-12-03.
//
// Deviations: below 640px two-column rows stack. The mobile designs pair a few
// short fields (First/Last name, Day/Cell phone) and stack others; one row
// setting can't say which, and long labels wrap badly side by side at 390px.
// The required asterisk is red-300: #EF3E42 is 3.86:1 on white.

const KROC_FORM_TYPES = [
  "text",
  "email",
  "phone",
  "number",
  "date",
  "time",
  "select",
  "textarea",
  "radio",
  "checkboxes",
  "checkbox",
  "heading",
  "paragraph",
  "hidden"
];
// Types that show something but collect nothing (no name, never required).
const KROC_FORM_CONTENT = ["heading", "paragraph"];

const krocFormSlug = (v) =>
  String(v || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60) || "field";

const krocFormYes = (v) => v === true || v === 1 || v === "1" || String(v).toLowerCase() === "yes";

// A form_json field -> one field definition.
function krocFormJsonField(x) {
  const f = x || {};
  const type = KROC_FORM_TYPES.includes(f.type) ? f.type : "text";
  const label = String(f.label || "").trim();
  const content = KROC_FORM_CONTENT.includes(type);
  return {
    type: type,
    label: label,
    name: content ? "" : krocFormSlug(f.name || label),
    placeholder: String(f.placeholder || "").trim(),
    help: String(f.help || "").trim(),
    text: String(f.text || "").trim(),
    value: String(f.value == null ? "" : f.value).trim(),
    param: String(f.param || "").trim(),
    required: !content && type !== "hidden" && krocFormYes(f.required),
    options: (Array.isArray(f.options) ? f.options : String(f.options || "").split(/\r?\n/))
      .map((o) => String(o).trim())
      .filter(Boolean)
  };
}

// form_json (text or object) -> [{ columns: [[field…], [field…]?] }], or null
// when there is none (then the block renders nothing).
function krocFormLayout(json) {
  let o = json;
  if (typeof o === "string") {
    if (!o.trim()) {
      return null;
    }
    try {
      o = JSON.parse(o);
    } catch (e) {
      console.warn("[forms] form_json is not valid JSON");
      return null;
    }
  }
  if (!o || !Array.isArray(o.rows)) {
    return null;
  }
  const shows = (f) => (f.type === "paragraph" ? f.text : f.label);
  const rows = o.rows
    .map((r) => ({
      columns: (Array.isArray(r && r.columns) ? r.columns : [])
        .slice(0, 2)
        .map((c) => (Array.isArray(c) ? c : []).map(krocFormJsonField).filter(shows))
    }))
    .filter((r) => r.columns.some((c) => c.length));
  return rows.length ? rows : null;
}

// labels make the field names; keep them unique so no value is overwritten
function krocFormUniqueNames(fields) {
  const seen = {};
  fields.forEach((f) => {
    if (!f.name) {
      return;
    }
    seen[f.name] = (seen[f.name] || 0) + 1;
    if (seen[f.name] > 1) {
      f.name = f.name + "_" + seen[f.name];
    }
  });
}

const KROC_FORM_CONTROL =
  "w-full min-w-0 rounded-lg border-0 bg-surface-muted px-4 py-[13px] text-[15px] text-content outline-none " +
  "placeholder:text-[#888] focus:ring-2 focus:ring-brand-navy-200/40 lg:rounded-md lg:px-[18px] lg:text-sm " +
  "group-data-[submitted]/form:invalid:ring-2 group-data-[submitted]/form:invalid:ring-brand-red-300";
// radio buttons and checkboxes
const KROC_FORM_CHOICE =
  "mt-[3px] h-[18px] w-[18px] flex-none accent-secondary " +
  "group-data-[submitted]/form:invalid:outline-2 group-data-[submitted]/form:invalid:outline-offset-2 " +
  "group-data-[submitted]/form:invalid:outline-brand-red-300 group-data-[submitted]/form:invalid:outline";

function KrocFormField(props) {
  const f = props.field;
  const id = React.useId();
  // a select shows its prompt grey, like a placeholder, until a choice is made
  const [picked, setPicked] = React.useState(false);
  // checkboxes: the ticked options, sent as one value ("A, B")
  const [ticked, setTicked] = React.useState([]);
  const selectRef = React.useRef(null);
  const firstBoxRef = React.useRef(null);
  React.useEffect(() => {
    const el = selectRef.current || firstBoxRef.current;
    const form = el && el.form;
    if (!form) {
      return undefined;
    }
    const onReset = () => {
      setPicked(false);
      setTicked([]);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);
  // a required checkbox group needs one tick; the browser can't say that itself
  const needsTick = !!f && f.type === "checkboxes" && f.required && ticked.length === 0;
  React.useEffect(() => {
    if (firstBoxRef.current) {
      firstBoxRef.current.setCustomValidity(needsTick ? "Choose at least one option." : "");
    }
  }, [needsTick]);

  if (!f) {
    return null;
  }
  if (f.type === "hidden") {
    let value = f.value;
    if (f.param) {
      const fromUrl = new URLSearchParams(window.location.search).get(f.param);
      if (fromUrl !== null && fromUrl.trim()) {
        value = fromUrl.trim().slice(0, 500);
      }
    }
    return f.name ? <input type="hidden" name={f.name} value={value} /> : null;
  }
  if (f.type === "heading") {
    return f.label ? (
      <h3 className="mt-2 mb-3 text-[17px] font-bold text-content lg:text-[19px]">{f.label}</h3>
    ) : null;
  }
  if (f.type === "paragraph") {
    return f.text ? (
      <p className="mb-3.5 text-[13px] leading-[1.6] whitespace-pre-line text-content-muted lg:text-[14px]">
        {f.text}
      </p>
    ) : null;
  }
  if (!f.label) {
    return null;
  }

  const star = f.required && (
    <span className="ml-0.5 text-brand-red-300" aria-hidden="true">
      *
    </span>
  );
  const help = f.help && <p className="mt-1.5 text-[12px] text-content-muted">{f.help}</p>;

  if (f.type === "checkbox") {
    return (
      <div className="mb-3 lg:mb-3.5">
        <label className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-content">
          <input
            type="checkbox"
            name={f.name}
            value="Yes"
            required={f.required}
            className={KROC_FORM_CHOICE}
          />
          <span>
            {f.label}
            {star}
          </span>
        </label>
        {help}
      </div>
    );
  }
  if (f.type === "radio" || f.type === "checkboxes") {
    const multi = f.type === "checkboxes";
    const toggle = (o) =>
      setTicked((t) => (t.includes(o) ? t.filter((x) => x !== o) : t.concat(o)));
    return (
      <fieldset className="mb-3 lg:mb-3.5">
        <legend className="mb-1.5 block text-[13px] font-medium text-content lg:mb-[7px]">
          {f.label}
          {star}
        </legend>
        <div className="flex flex-col gap-2">
          {f.options.map((o, i) => (
            <label
              key={o}
              className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-content"
            >
              {multi ? (
                <input
                  type="checkbox"
                  ref={i === 0 ? firstBoxRef : undefined}
                  checked={ticked.includes(o)}
                  onChange={() => toggle(o)}
                  className={KROC_FORM_CHOICE}
                />
              ) : (
                <input
                  type="radio"
                  name={f.name}
                  value={o}
                  required={f.required}
                  className={KROC_FORM_CHOICE}
                />
              )}
              <span>{o}</span>
            </label>
          ))}
        </div>
        {multi && <input type="hidden" name={f.name} value={ticked.join(", ")} />}
        {help}
      </fieldset>
    );
  }

  const common = {
    id: id,
    name: f.name,
    required: f.required,
    placeholder: f.placeholder || undefined,
    className: KROC_FORM_CONTROL
  };

  let control;
  if (f.type === "textarea") {
    control = (
      <textarea {...common} rows={4} className={cx(KROC_FORM_CONTROL, "block resize-y")}></textarea>
    );
  } else if (f.type === "select") {
    control = (
      <div className="relative">
        <select
          {...common}
          placeholder={undefined}
          defaultValue=""
          ref={selectRef}
          onChange={(e) => setPicked(e.target.value !== "")}
          className={cx(KROC_FORM_CONTROL, "appearance-none pr-10", !picked && "text-[#888]")}
        >
          <option value="" disabled>
            {f.placeholder || "Select an option"}
          </option>
          {f.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <Icon
          className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-content-muted"
          id="#i-chev"
        />
      </div>
    );
  } else {
    const typeAttr =
      { phone: "tel", number: "number", date: "date", time: "time", email: "email" }[f.type] ||
      "text";
    const auto = { email: "email", phone: "tel" }[f.type];
    control = (
      <input
        {...common}
        type={typeAttr}
        autoComplete={auto}
        inputMode={f.type === "number" ? "numeric" : undefined}
      />
    );
  }

  return (
    <div className="mb-3 lg:mb-3.5">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-content lg:mb-[7px]">
        {f.label}
        {star}
      </label>
      {control}
      {help}
    </div>
  );
}

// ── Embedded forms ─────────────────────────────────────────────────────
// A form made in another service, shown in a frame. Any https form page works
// (Wufoo, Jotform, Google Forms, Microsoft Forms, Typeform, Cognito, …); its
// entries stay in that service and nothing reaches Leads. Only the frame is
// loaded, never the service's embed script: on the stage domain a script on
// the page can read the visitor's Zesty session (docs/editor-security.md).
// Height: Wufoo ("<px>|<key>") and Jotform ("setHeight:<px>:<id>") frames
// report their height by postMessage and the frame follows it; other services
// keep the set height (default 800). Zesty addresses are refused: a page
// framed from another Zesty site could read the same session.
const KROC_EMBED_REFUSED = /(^|[.])(zesty[.]io|zesty[.]dev)$/i;

function krocFormEmbedService(host) {
  const h = String(host || "").toLowerCase();
  const known = [
    [/wufoo[.]com$/, "Wufoo"],
    [/jotform[.](com|pro)$/, "Jotform"],
    [/^docs[.]google[.]com$|^forms[.]gle$/, "Google Forms"],
    [/forms[.](office|microsoft)[.]com$/, "Microsoft Forms"],
    [/typeform[.]com$/, "Typeform"],
    [/cognitoforms[.]com$/, "Cognito Forms"],
    [/formstack[.]com$/, "Formstack"]
  ].find((k) => k[0].test(h));
  return known ? known[1] : h;
}

// A pasted link, iframe code or Wufoo embed code -> { src, height, service }
// or { error } ("" when empty).
function krocFormEmbedSrc(input) {
  const text = String(input || "").trim();
  if (!text) {
    return { error: "" };
  }
  const h = text.match(/['"]?height['"]?\s*[:=]\s*['"]?(\d{3,5})(?![\d%])/i);
  let raw = text;
  const user = text.match(/userName['"]?\s*:\s*['"]([\w-]+)['"]/);
  const hash = text.match(/formHash['"]?\s*:\s*['"]([\w-]+)['"]/);
  if (user && hash) {
    raw = "https://" + user[1] + ".wufoo.com/embed/" + hash[1] + "/";
  } else if (/</.test(text)) {
    const src = text.match(/<iframe[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i);
    const any = text.match(/https:[/][/][^\s"'<>]+/);
    raw = src ? src[1].split("&amp;").join("&") : any ? any[0] : "";
  }
  let u;
  try {
    u = new URL(raw);
  } catch (e) {
    return { error: "That isn’t a web address or an embed code." };
  }
  if (u.protocol !== "https:") {
    return { error: "The form’s address has to start with https://." };
  }
  if (u.username || u.password) {
    return { error: "The address can’t carry a user name or password." };
  }
  if (KROC_EMBED_REFUSED.test(u.hostname) || u.hostname === window.location.hostname) {
    return {
      error:
        "A Zesty address can’t be embedded: a page there could read the editor’s Zesty sign-in."
    };
  }
  if (/wufoo[.]com$/i.test(u.hostname)) {
    u.pathname = u.pathname.replace(/^[/]forms[/]/, "/embed/");
    // without an embedKey the frame never reports its height
    const wufooHash = u.pathname.split("/")[2];
    if (wufooHash && !u.searchParams.get("embedKey")) {
      u.searchParams.set("embedKey", wufooHash);
    }
  }
  if (u.hostname === "docs.google.com" && /[/]viewform$/.test(u.pathname)) {
    u.searchParams.set("embedded", "true");
  }
  return { src: u.href, height: h ? h[1] : "", service: krocFormEmbedService(u.hostname) };
}

// form_json -> { src, height, service } for an embedded form, { error } for a
// broken one, null for a built one.
function krocFormEmbedOf(json) {
  let o = json;
  if (typeof o === "string") {
    try {
      o = JSON.parse(o);
    } catch (e) {
      return null;
    }
  }
  if (!o || o.mode !== "embed") {
    return null;
  }
  const e = o.embed || {};
  const r = krocFormEmbedSrc(e.url);
  return r.src
    ? Object.assign(r, { height: String(e.height || "").trim() })
    : { error: r.error || "No address." };
}

function KrocFormEmbed(props) {
  const frameRef = React.useRef(null);
  const set = parseInt(props.height, 10);
  const start = set >= 200 && set <= 20000 ? set : 800;
  const [height, setHeight] = React.useState(start);
  React.useEffect(() => setHeight(start), [start, props.src]);
  React.useEffect(() => {
    const onMessage = (e) => {
      const frame = frameRef.current;
      if (!frame || e.source !== frame.contentWindow || typeof e.data !== "string") {
        return;
      }
      const m = e.data.match(/^(\d+)[|]/) || e.data.match(/^setHeight:(\d+)/);
      if (m) {
        const px = parseInt(m[1], 10);
        if (px >= 100 && px <= 20000) {
          setHeight(px);
        }
      } else if (e.data === "formSubmitted" || e.data.indexOf("scrollIntoView") === 0) {
        frame.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  const service = props.service || "the form service";
  // Wufoo's /embed/ page is the bare frame; its /forms/ page stands alone
  const open = props.src.replace(/(wufoo[.]com)[/]embed[/]/, "$1/forms/");
  return (
    <div>
      <iframe
        ref={frameRef}
        src={props.src}
        title={props.title || "Form"}
        height={height}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
        className="block w-full border-0"
      ></iframe>
      <p className="mt-2 px-1 text-[12px] text-content-muted">
        Trouble with the form?{" "}
        <a
          href={open}
          target="_blank"
          rel="noopener"
          className="text-brand-link underline decoration-brand-red-200"
        >
          Open it in a new tab
        </a>{" "}
        ({service}).
      </p>
    </div>
  );
}

// Email Submissions To -> clean addresses. Commas, semicolons, spaces or new
// lines separate them; anything without an @ is dropped.
function krocFormEmails(text) {
  return String(text || "")
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
}

function KrocForm(props) {
  const d = props.data || {};
  const formRef = React.useRef(null);
  const [state, setState] = React.useState("idle"); // idle | sending | done | error
  const [submitted, setSubmitted] = React.useState(false);

  const heading = String(d.heading || "").trim();
  const intro = String(d.intro || "").trim();
  const formName = String(d.formName || "").trim() || heading || "Custom form";
  const submitLabel = String(d.submitLabel || "").trim() || "Submit";
  const emailTo = krocFormEmails(d.emailTo).join(",");
  const redirect = String(d.redirectUrl || "").trim();
  const wantsRedirect = /redirect/i.test(String(d.behavior || "")) && redirect !== "";
  const success =
    String(d.successMessage || "").trim() ||
    "Thank you! We received your submission and will be in touch.";

  const embed = krocFormEmbedOf(d.json);
  if (embed && embed.error) {
    console.warn("[forms] embedded form not shown:", embed.error);
    return null;
  }
  const rows = embed ? null : krocFormLayout(d.json);
  if (!embed && !rows) {
    return null;
  }
  if (rows) {
    krocFormUniqueNames(rows.flatMap((r) => r.columns.flat()));
  }

  const onSubmit = (e) => {
    e.preventDefault();
    const form = formRef.current;
    setSubmitted(true);
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (props.preview) {
      // the Form Editor's preview: check the fields, send nothing
      setSubmitted(false);
      setState("done");
      return;
    }
    setState("sending");
    const body = new URLSearchParams(new FormData(form));
    fetch(window.location.pathname + window.location.search, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("HTTP " + res.status);
        }
        form.reset();
        setSubmitted(false);
        if (wantsRedirect) {
          window.location.href = krocExternalUrl(redirect);
          return;
        }
        setState("done");
      })
      .catch((err) => {
        console.warn("[forms] submit failed", err);
        setState("error");
      });
  };

  const introText = intro && (
    <p className="whitespace-pre-line text-[13px] leading-[1.6] text-content-muted lg:text-[14.5px]">
      {intro}
    </p>
  );

  return (
    <div>
      {heading && <h2 className={KROC_SECTION_HEAD}>{heading}</h2>}
      {intro && <div className="mb-3.5 lg:hidden">{introText}</div>}
      <div
        className={cx(
          "rounded-[20px] bg-surface",
          embed ? "p-2.5 lg:px-6 lg:py-6" : "p-[22px] lg:px-12 lg:py-10"
        )}
      >
        {intro && (
          <div className={cx("mb-6 hidden max-w-[820px] lg:block", embed && "px-4 pt-3")}>
            {introText}
          </div>
        )}

        {embed ? (
          <KrocFormEmbed
            src={embed.src}
            height={embed.height}
            service={embed.service}
            title={heading || formName}
          />
        ) : state === "done" ? (
          <div role="status" className="flex flex-col items-start gap-3 py-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success text-white">
              <Icon className="h-5 w-5" id="#i-check" />
            </span>
            <p className="text-[15px] leading-[1.6] text-content lg:text-base">{success}</p>
            {props.preview && (
              <p className="text-[12.5px] text-content-muted">Preview: nothing was sent.</p>
            )}
            <button
              type="button"
              className="text-[13px] text-brand-link underline decoration-brand-red-200"
              onClick={() => setState("idle")}
            >
              Submit another response
            </button>
          </div>
        ) : (
          <form
            ref={formRef}
            method="post"
            noValidate
            onSubmit={onSubmit}
            data-submitted={submitted ? "" : undefined}
            className="group/form"
          >
            <input type="hidden" name="zlf" value={formName} />
            {emailTo && <input type="hidden" name="zcf" value="1" />}
            {emailTo && <input type="hidden" name="email_override" value={emailTo} />}

            <div>
              {rows.map((r, i) => (
                <div
                  key={i}
                  className={cx(
                    "grid gap-x-3 lg:gap-x-6",
                    r.columns.length > 1 && "sm:grid-cols-2"
                  )}
                >
                  {r.columns.map((c, j) => (
                    <div key={j} className="min-w-0">
                      {c.map((f, k) => (
                        <KrocFormField key={f.type + f.name + k} field={f} />
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {state === "error" && (
              <p
                role="alert"
                className="mb-3 flex items-center gap-2 text-[13px] text-brand-red-300"
              >
                <Icon className="h-4 w-4 flex-none" id="#i-warn" />
                Something went wrong sending the form. Please try again.
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block mt-1 lg:w-auto"
              disabled={state === "sending"}
            >
              {state === "sending" ? "Sending…" : submitLabel}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
