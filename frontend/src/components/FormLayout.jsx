import authBackground from "../assets/placeholders/aurora-field.svg";

export default function FormLayout({
  eyebrow,
  title,
  accent,
  description,
  children,
  compact = false,
}) {
  return (
    <section
      className={`form-view${compact ? " form-view-compact" : ""}`}
      style={{ "--section-art": `url("${authBackground}")` }}
    >
      <div className="form-story">
        <p className="eyebrow">
          <span className="status-dot" />
          {eyebrow}
        </p>
        <h1>
          {title}
          <br />
          <span className="serif-accent">{accent}</span>
        </h1>
        <p>{description}</p>
        <span className="blob-mark" aria-hidden="true" />
      </div>
      <div className="form-panel surface-card">{children}</div>
    </section>
  );
}
