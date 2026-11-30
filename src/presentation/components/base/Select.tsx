import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import "./base.css";
import { joinClass } from "./joinClass";

export type SelectProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  name?: string;
  children?: ReactNode;
};

/** Radix select root (shadcn-style). Compose with Trigger / Value / Content / Item. */
export function Select({ children, ...rest }: SelectProps) {
  return <SelectPrimitive.Root {...rest}>{children}</SelectPrimitive.Root>;
}

export type SelectTriggerProps = {
  invalid?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>, "className" | "children">;

export function SelectTrigger({
  invalid = false,
  className,
  children,
  ...rest
}: SelectTriggerProps) {
  return (
    <SelectPrimitive.Trigger
      className={joinClass("select", invalid && "select--invalid", className)}
      {...rest}
    >
      {children}
      <SelectPrimitive.Icon className="select__icon" asChild>
        <ChevronDown size={16} aria-hidden />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export type SelectValueProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Value>;

export function SelectValue(props: SelectValueProps) {
  return <SelectPrimitive.Value {...props} />;
}

export type SelectContentProps = {
  className?: string;
  children?: ReactNode;
  position?: "item-aligned" | "popper";
} & Omit<
  ComponentPropsWithoutRef<typeof SelectPrimitive.Content>,
  "className" | "children" | "position"
>;

export function SelectContent({
  className,
  children,
  position = "popper",
  ...rest
}: SelectContentProps) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        className={joinClass("select__content", className)}
        position={position}
        {...rest}
      >
        <SelectPrimitive.ScrollUpButton className="select__scroll">
          <ChevronUp size={14} aria-hidden />
        </SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className="select__viewport">{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="select__scroll">
          <ChevronDown size={14} aria-hidden />
        </SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export type SelectItemProps = {
  value: string;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
} & Omit<
  ComponentPropsWithoutRef<typeof SelectPrimitive.Item>,
  "value" | "disabled" | "className" | "children"
>;

export function SelectItem({ className, children, ...rest }: SelectItemProps) {
  return (
    <SelectPrimitive.Item className={joinClass("select__item", className)} {...rest}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="select__check">
        <Check size={14} aria-hidden />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export type SelectGroupProps = ComponentPropsWithoutRef<typeof SelectPrimitive.Group>;

export function SelectGroup(props: SelectGroupProps) {
  return <SelectPrimitive.Group {...props} />;
}

export type SelectLabelProps = {
  className?: string;
  children?: ReactNode;
} & Omit<ComponentPropsWithoutRef<typeof SelectPrimitive.Label>, "className" | "children">;

export function SelectLabel({ className, children, ...rest }: SelectLabelProps) {
  return (
    <SelectPrimitive.Label className={joinClass("select__label", className)} {...rest}>
      {children}
    </SelectPrimitive.Label>
  );
}

export type SelectSeparatorProps = {
  className?: string;
} & Omit<ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>, "className">;

export function SelectSeparator({ className, ...rest }: SelectSeparatorProps) {
  return (
    <SelectPrimitive.Separator className={joinClass("select__separator", className)} {...rest} />
  );
}
