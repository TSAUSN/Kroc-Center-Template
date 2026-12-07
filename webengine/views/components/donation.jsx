function DonationBlock(props) {
  const d = props.data || {};
  if (!d.title) {
    return null;
  }

  const variant = (d.variant || "red").toLowerCase();
  const bg =
    variant === "navy" ? "bg-secondary" : variant === "dark" ? "bg-[#1c1b1f]" : "bg-primary";

  // QA 2531 (Erin): one column on desktop too: the text runs the full width
  // and the buttons sit underneath (the old 3fr/2fr split left a gap beside
  // the buttons). Optional background photo under a black 55% scrim, which
  // keeps the white text readable on any photo.
  const image = /^https?:\/\//.test(String(d.image || "")) ? d.image : "";
  return (
    <div
      className={cx(
        "relative grid grid-cols-1 gap-[18px] overflow-hidden rounded-card px-6 py-[30px] text-content-ondark lg:gap-7 lg:p-12",
        bg
      )}
    >
      {image && (
        <React.Fragment>
          <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/55"></div>
        </React.Fragment>
      )}
      <div className="relative">
        <h2 className="mb-2.5 text-[27px] leading-[1.12] tracking-[-0.01em] lg:text-[48px] lg:leading-[1.15]">
          {d.title}
        </h2>
        {d.body && <p className="text-[15px] leading-[1.6] opacity-90 lg:text-body-lg">{d.body}</p>}
      </div>
      {/* mobile: full-width stacked buttons (Figma mobile 6.17) */}
      <div className="relative grid gap-2 lg:flex lg:flex-wrap lg:gap-3">
        <a href={krocExternalUrl(d.primaryUrl) || "#"} className="btn btn-light">
          {d.primaryCta || "Donate Now"}
        </a>
        {d.secondaryCta && (
          <a href={krocExternalUrl(d.secondaryUrl) || "#"} className="btn btn-outline-light">
            {d.secondaryCta}
          </a>
        )}
      </div>
    </div>
  );
}
