import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function CardTile({
  children,
  className,
  style,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}) {
  const shellClass = cn(
    "glass-frame card-shine card-tile group relative",
    onClick && "cursor-pointer",
    className
  );
  const inner = <div className="card-tile-inner">{children}</div>;

  if (onClick) {
    return (
      <div
        role="button"
        tabIndex={0}
        className={shellClass}
        style={style}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        }}
      >
        {inner}
      </div>
    );
  }

  return (
    <div className={shellClass} style={style}>
      {inner}
    </div>
  );
}
