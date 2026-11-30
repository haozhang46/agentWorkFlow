import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import "./base.css";
import { joinClass } from "./joinClass";

export type ScrollAreaProps = {
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root>, "className" | "children">;

/** Radix scroll area (shadcn-style) with a thin vertical scrollbar. */
export function ScrollArea({ className, children, ...rest }: ScrollAreaProps) {
  return (
    <ScrollAreaPrimitive.Root className={joinClass("scroll-area", className)} {...rest}>
      <ScrollAreaPrimitive.Viewport className="scroll-area__viewport">
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
}

export type ScrollBarProps = {
  className?: string;
  orientation?: "vertical" | "horizontal";
} & Omit<
  ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  "className" | "orientation"
>;

export function ScrollBar({ className, orientation = "vertical", ...rest }: ScrollBarProps) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      orientation={orientation}
      className={joinClass(
        "scroll-area__bar",
        orientation === "horizontal" && "scroll-area__bar--horizontal",
        className,
      )}
      {...rest}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb className="scroll-area__thumb" />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  );
}
