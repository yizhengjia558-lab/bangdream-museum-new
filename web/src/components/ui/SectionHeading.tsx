interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function SectionHeading({ title, subtitle, action }: SectionHeadingProps) {
  return (
    <div className="section-heading-gbp mb-10 flex flex-wrap items-end justify-between gap-4 sm:mb-12">
      <div className="section-heading-gbp__main">
        <div className="section-heading-gbp__title-row">
          <span className="section-heading-gbp__ribbon" aria-hidden />
          <h2 className="section-title">{title}</h2>
          <span className="section-heading-gbp__star" aria-hidden>
            ✦
          </span>
        </div>
        <span className="section-heading-gbp__rule" aria-hidden />
        {subtitle && <p className="section-subtitle mt-3">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
