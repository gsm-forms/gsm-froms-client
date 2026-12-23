import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// 피그마 GSM/Button: 높이 40(sm) / 48(md) / 56(lg), 글자 14 / 16 / 16, 모서리 8
const button = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:bg-disabled disabled:text-disabled-text",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white hover:bg-brand-hover active:bg-brand-pressed",
        secondary:
          "border border-border-input bg-surface text-text hover:bg-disabled active:bg-closed-bg",
        ghost: "text-text hover:bg-disabled active:bg-closed-bg",
        danger:
          "bg-error text-white hover:bg-danger-hover active:bg-danger-pressed",
      },
      size: {
        sm: "h-10 px-4 text-[14px] leading-5",
        md: "h-12 px-5 text-body",
        lg: "h-14 px-6 text-body",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof button> & { asChild?: boolean };

export function Button({ className, variant, size, asChild, ...props }: Props) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={cn(button({ variant, size }), className)}
      {...(asChild ? {} : { type: props.type ?? "button" })}
      {...props}
    />
  );
}
