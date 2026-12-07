/* mosaic span pattern (prototype): 2x2 · 1x1 · 1x1 · 1x2 · 2x1 · 1x1 · 1x1 */
const MOSAIC_SPANS = ["col-span-2 row-span-2", "", "", "row-span-2", "col-span-2", "", ""];

function GalleryTile(props) {
  return (
    <div
      className={cx("cursor-pointer overflow-hidden rounded-[14px] bg-surface-muted", props.span)}
      onClick={props.onClick}
    >
      <img
        src={props.image.src}
        alt={props.image.alt || ""}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function GalleryLightbox(props) {
  const images = props.images;
  const img = images[props.index];

  React.useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        props.onClose();
      }
      if (e.key === "ArrowLeft") {
        props.onMove(-1);
      }
      if (e.key === "ArrowRight") {
        props.onMove(1);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const stop = (e) => e.stopPropagation();
  const caption = [img.alt, props.index + 1 + " of " + images.length].filter(Boolean).join(" · ");

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(14,14,16,0.85)]"
      role="dialog"
      aria-modal="true"
      onClick={props.onClose}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={props.onClose}
        className="absolute right-5 top-[18px] flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[rgba(255,255,255,0.15)] text-white"
      >
        <Icon className="h-4 w-4" id="#i-close" />
      </button>
      <button
        type="button"
        aria-label="Previous image"
        onClick={(e) => {
          stop(e);
          props.onMove(-1);
        }}
        className="absolute left-5 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[rgba(255,255,255,0.15)] text-white"
      >
        <Icon className="h-4 w-4 rotate-90" id="#i-chev" />
      </button>
      <button
        type="button"
        aria-label="Next image"
        onClick={(e) => {
          stop(e);
          props.onMove(1);
        }}
        className="absolute right-5 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[rgba(255,255,255,0.15)] text-white"
      >
        <Icon className="h-4 w-4 -rotate-90" id="#i-chev" />
      </button>
      <div className="max-w-[75%]" onClick={stop}>
        <img src={img.src} alt={img.alt || ""} className="max-h-[75vh] w-auto rounded-[14px]" />
        <div className="mt-3 text-center text-[13.5px] text-white opacity-85">{caption}</div>
      </div>
    </div>
  );
}

// Carousel (Figma 6.23 "See it before you sign in"): ONE full-width slide at
// a time on a dark stage, white prev/next buttons, red position dots, and the
// image's title as a caption under the dots. The image is contained, not
// cropped, so a screenshot is never cut off (the stage letterboxes it). The
// stage is 16:9 on mobile and the design's 470px band on desktop. Swipe on
// touch; click opens the lightbox.
function GalleryCarousel(props) {
  const images = props.images;
  const n = images.length;
  const [idx, setIdx] = React.useState(0);
  const touch = React.useRef(null);
  const go = (dir) => setIdx((i) => (i + dir + n) % n);
  const img = images[idx];
  const arrowCls =
    "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-surface text-content shadow-card lg:h-[42px] lg:w-[42px]";

  return (
    <div>
      <div
        className="relative overflow-hidden rounded-[14px] bg-[#111114] lg:rounded-2xl"
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touch.current == null) {
            return;
          }
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 40) {
            go(dx < 0 ? 1 : -1);
          }
        }}
      >
        <img
          src={img.src}
          alt={img.alt || ""}
          className={cx(
            "block aspect-[16/9] w-full cursor-pointer lg:aspect-auto lg:h-[470px]",
            // QA 2537: Slide Fit "cover" fills the stage edge to edge (crops)
            props.cover ? "object-cover" : "object-contain"
          )}
          onClick={() => props.onSelect(idx)}
        />
        {n > 1 && (
          <React.Fragment>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => go(-1)}
              className={cx(arrowCls, "left-3 lg:left-4")}
            >
              <Icon className="h-4 w-4 rotate-90" id="#i-chev" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => go(1)}
              className={cx(arrowCls, "right-3 lg:right-4")}
            >
              <Icon className="h-4 w-4 -rotate-90" id="#i-chev" />
            </button>
          </React.Fragment>
        )}
      </div>
      {n > 1 && (
        <div className="mt-3 flex justify-center gap-[7px]">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={"Show image " + (i + 1) + " of " + n}
              aria-current={i === idx ? "true" : undefined}
              onClick={() => setIdx(i)}
              className={cx(
                "h-[7px] w-[7px] cursor-pointer rounded-full lg:h-2 lg:w-2",
                i === idx ? "bg-primary" : "bg-[#d2d2d6]"
              )}
            ></button>
          ))}
        </div>
      )}
      {img.alt && (
        <p className="mt-2.5 text-center text-[11.5px] leading-[1.55] text-content-muted lg:mt-4 lg:text-[13.5px]">
          {img.alt}
        </p>
      )}
    </div>
  );
}

function ImageGallery(props) {
  const d = props.data || {};
  const images = []
    .concat(d.images || [])
    .flat()
    .filter((row) => row && row.src);
  if (!images.length) {
    return null;
  }

  const layout = (d.layout || "mosaic").toLowerCase();

  const [lightbox, setLightbox] = React.useState(-1);
  const move = (dir) => setLightbox((cur) => (cur + dir + images.length) % images.length);

  let body;
  if (layout === "carousel") {
    body = (
      <GalleryCarousel
        images={images}
        onSelect={setLightbox}
        cover={String(d.slideFit || "").toLowerCase() === "cover"}
      />
    );
  } else if (layout === "grid") {
    body = (
      <div className="grid auto-rows-[160px] grid-cols-2 gap-2.5 lg:grid-cols-4">
        {images.map((img, i) => (
          <GalleryTile key={i} image={img} onClick={() => setLightbox(i)} />
        ))}
      </div>
    );
  } else {
    /* mosaic — the fixed pattern supports MOSAIC_SPANS.length images */
    body = (
      <div className="grid auto-rows-[160px] grid-flow-dense grid-cols-2 gap-2.5 lg:grid-cols-4">
        {images.slice(0, MOSAIC_SPANS.length).map((img, i) => (
          <GalleryTile key={i} image={img} span={MOSAIC_SPANS[i]} onClick={() => setLightbox(i)} />
        ))}
      </div>
    );
  }

  return (
    <div>
      {d.eyebrow && (
        <div className="mb-1.5 text-[11px] tracking-[.14em] text-brand-red-300 uppercase lg:mb-2">
          {d.eyebrow}
        </div>
      )}
      {d.title && <h3 className={KROC_SECTION_HEAD}>{d.title}</h3>}
      {body}
      {lightbox >= 0 && (
        <GalleryLightbox
          images={images}
          index={lightbox}
          onClose={() => setLightbox(-1)}
          onMove={move}
        />
      )}
    </div>
  );
}
