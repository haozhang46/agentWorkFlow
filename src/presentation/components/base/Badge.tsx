import type { HTMLAttributes, ReactNode } from "react";
import "./base.css";
import { joinClass } from "./joinClass";

export type BadgeVariant = "default" | "secondary" | "outline";

export type BadgeProps = {
  variant?: BadgeVariant;
  className?: string;
  children?: ReactNode;
} & Omit<HTMLAttributes<HTMLSpanElement>, "children" | "className">;

/** Inline status chip (shadcn-style). Use instead of ad-hoc label spans. */
export function Badge({ variant = "default", className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={joinClass("badge", variant !== "default" && `badge--${variant}`, className)}
      {...rest}
    >
      {children}
    </span>
  );
}
