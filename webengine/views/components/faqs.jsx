function FaqList(props) {
  const items = props.items || [];
  const [open, setOpen] = React.useState(0);

  return (
    <div>
      {props.title && <h3 className={KROC_SECTION_HEAD}>{props.title}</h3>}
      <div className="overflow-hidden rounded-card bg-surface">
        {items.map((item, i) => (
          <div key={i} className={cx(i > 0 && "border-t border-[#eaeaee]")}>
            <button
              type="button"
              aria-expanded={open === i}
              onClick={() => setOpen(open === i ? -1 : i)}
              className="flex w-full cursor-pointer items-center justify-between gap-3.5 p-[18px] text-left text-[15.5px] text-content lg:gap-4 lg:px-7 lg:py-[22px] lg:text-body-lg"
            >
              <span>{item.question}</span>
              <span
                className={cx(
                  "inline-flex h-6 w-6 flex-none items-center justify-center rounded-full bg-surface-muted text-body-md transition-transform duration-200",
                  open === i && "rotate-45"
                )}
              >
                +
              </span>
            </button>
            {open === i && (
              <div
                className="px-[18px] pb-5 text-[14px] leading-[1.6] text-content lg:px-7 lg:pb-6 lg:text-[14.5px] lg:leading-[1.65]"
                dangerouslySetInnerHTML={item.answerHtml}
              ></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
