import * as AvatarPrimitive from "@radix-ui/react-avatar";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import "./base.css";
import { joinClass } from "./joinClass";

export type AvatarProps = {
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>, "className" | "children">;

/** Radix avatar root (shadcn-style). Compose with AvatarImage / AvatarFallback. */
export function Avatar({ className, children, ...rest }: AvatarProps) {
  return (
    <AvatarPrimitive.Root className={joinClass("avatar", className)} {...rest}>
      {children}
    </AvatarPrimitive.Root>
  );
}

export type AvatarImageProps = {
  className?: string;
} & Omit<ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>, "className">;

export function AvatarImage({ className, ...rest }: AvatarImageProps) {
  return <AvatarPrimitive.Image className={joinClass("avatar__image", className)} {...rest} />;
}

export type AvatarFallbackProps = {
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>, "className" | "children">;

export function AvatarFallback({ className, children, ...rest }: AvatarFallbackProps) {
  return (
    <AvatarPrimitive.Fallback className={joinClass("avatar__fallback", className)} {...rest}>
      {children}
    </AvatarPrimitive.Fallback>
  );
}
