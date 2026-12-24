import type { ButtonHTMLAttributes, ReactNode } from "react";
import clsx from "clsx";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "text" | "danger";
  children: ReactNode;
}

export function Button({ variant = "primary", className, children, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "button",
        {
          "start-button": variant === "primary",
          "secondary-button": variant === "secondary",
          "text-btn": variant === "text",
          "account-danger": variant === "danger",
        },
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
