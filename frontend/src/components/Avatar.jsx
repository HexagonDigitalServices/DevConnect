import { useEffect, useState } from "react";

export default function Avatar({ src, alt = "", name = "", className = "" }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const initials = (name || alt.split("'s")[0])
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  if (!src || failed)
    return (
      <span
        className={`${className} avatar-placeholder`}
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
      >
        <span aria-hidden="true">{initials || "✦"}</span>
      </span>
    );
  return (
    <img
      className={className}
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}
