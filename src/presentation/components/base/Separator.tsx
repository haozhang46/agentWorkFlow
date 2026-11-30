import * as SeparatorPrimitive from "@radix-ui/react-separator";
import type { ComponentPropsWithoutRef } from "react";
import "./base.css";
import { joinClass } from "./joinClass";

export type SeparatorProps = {
  className?: string;
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
} & Omit<
  ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>,
  "className" | "orientation" | "decorative"
>;

/** Radix separator (shadcn-style). */
export function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...rest
}: SeparatorProps) {
  return (
    <SeparatorPrimitive.Root
      decorative={decorative}
      orientation={orientation}
      className={joinClass(
        "separator",
        orientation === "vertical" && "separator--vertical",
        className,
      )}
      {...rest}
    />
  );
}
