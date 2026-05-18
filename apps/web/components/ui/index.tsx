import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes
} from "react";

type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-control font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "min-h-10 px-3 text-ql-meta" : "min-h-control px-card text-ql-body",
        variant === "primary" && "bg-action text-white",
        variant === "secondary" &&
          "border border-border bg-surface text-foreground shadow-surface",
        variant === "ghost" && "bg-transparent text-secondary",
        variant === "danger" && "bg-danger text-white",
        className
      )}
      type={type}
      {...props}
    />
  );
}

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "min-h-control w-full rounded-control border border-border bg-surface-soft px-3 text-right text-ql-body text-foreground outline-none transition-colors placeholder:text-muted focus:border-action disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "min-h-28 w-full resize-y rounded-control border border-border bg-surface-soft px-3 py-3 text-right text-ql-body text-foreground outline-none transition-colors placeholder:text-muted focus:border-action disabled:cursor-not-allowed disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "w-full rounded-card border border-border bg-surface p-card shadow-surface",
        className
      )}
      {...props}
    />
  );
}

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: Tone;
};

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center rounded-badge border px-2 text-ql-badge",
        tone === "neutral" && "border-border bg-surface-soft text-secondary",
        tone === "accent" &&
          "border-accent/20 bg-accent/10 text-accent",
        tone === "success" &&
          "border-success/20 bg-success/10 text-success",
        tone === "warning" &&
          "border-warning/20 bg-warning/10 text-warning",
        tone === "danger" && "border-danger/20 bg-danger/10 text-danger",
        className
      )}
      {...props}
    />
  );
}

export type TabsProps = HTMLAttributes<HTMLDivElement> & {
  tabs: Array<{
    value: string;
    label: ReactNode;
    disabled?: boolean;
  }>;
  activeValue: string;
};

export function Tabs({ activeValue, className, tabs, ...props }: TabsProps) {
  return (
    <div
      className={cn(
        "flex gap-2 overflow-x-auto rounded-control bg-surface-soft p-1",
        className
      )}
      role="tablist"
      {...props}
    >
      {tabs.map((tab) => (
        <button
          aria-selected={tab.value === activeValue}
          className={cn(
            "min-h-10 shrink-0 rounded-control px-3 text-ql-meta font-semibold text-secondary",
            tab.value === activeValue && "bg-surface text-foreground shadow-surface",
            tab.disabled && "cursor-not-allowed opacity-50"
          )}
          disabled={tab.disabled}
          key={tab.value}
          role="tab"
          type="button"
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export type OverlayPlaceholderProps = HTMLAttributes<HTMLDivElement> & {
  open?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
};

export function Sheet({
  children,
  className,
  description,
  footer,
  open = false,
  title,
  ...props
}: OverlayPlaceholderProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-foreground/30 p-page">
      <section
        className={cn(
          "w-full rounded-card border border-border bg-surface p-card shadow-surface",
          className
        )}
        role="dialog"
        {...props}
      >
        {title ? <h2 className="text-ql-card-title text-foreground">{title}</h2> : null}
        {description ? (
          <p className="mt-2 text-ql-body text-secondary">{description}</p>
        ) : null}
        {children ? <div className="mt-4">{children}</div> : null}
        {footer ? <div className="mt-4">{footer}</div> : null}
      </section>
    </div>
  );
}

export function Modal({
  children,
  className,
  description,
  footer,
  open = false,
  title,
  ...props
}: OverlayPlaceholderProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/30 p-page">
      <section
        className={cn(
          "w-full max-w-md rounded-card border border-border bg-surface p-card shadow-surface",
          className
        )}
        role="dialog"
        {...props}
      >
        {title ? <h2 className="text-ql-card-title text-foreground">{title}</h2> : null}
        {description ? (
          <p className="mt-2 text-ql-body text-secondary">{description}</p>
        ) : null}
        {children ? <div className="mt-4">{children}</div> : null}
        {footer ? <div className="mt-4">{footer}</div> : null}
      </section>
    </div>
  );
}

export type ToastProps = HTMLAttributes<HTMLDivElement> & {
  tone?: Tone;
  title: ReactNode;
  description?: ReactNode;
};

export function Toast({
  className,
  description,
  title,
  tone = "neutral",
  ...props
}: ToastProps) {
  return (
    <div
      className={cn(
        "rounded-card border bg-surface p-card shadow-surface",
        tone === "neutral" && "border-border",
        tone === "accent" && "border-accent/30",
        tone === "success" && "border-success/30",
        tone === "warning" && "border-warning/30",
        tone === "danger" && "border-danger/30",
        className
      )}
      role="status"
      {...props}
    >
      <p className="text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mt-1 text-ql-body text-secondary">{description}</p>
      ) : null}
    </div>
  );
}

export type StateProps = HTMLAttributes<HTMLDivElement> & {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

export function EmptyState({
  action,
  className,
  description,
  title,
  ...props
}: StateProps) {
  return (
    <Card className={cn("text-center", className)} {...props}>
      <p className="text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mx-auto mt-2 max-w-sm text-ql-body text-secondary">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </Card>
  );
}

export function LockedState({
  action,
  className,
  description,
  title,
  ...props
}: StateProps) {
  return (
    <Card className={cn("border-warning/30 bg-warning/10", className)} {...props}>
      <Badge tone="warning">{"\u0642\u0641\u0644 \u0634\u062f\u0647"}</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mt-2 text-ql-body text-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </Card>
  );
}

export function LoadingSkeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-card bg-surface-soft",
        className ?? "h-24 w-full"
      )}
      aria-busy="true"
      {...props}
    />
  );
}

export function ErrorState({
  action,
  className,
  description,
  title,
  ...props
}: StateProps) {
  return (
    <Card className={cn("border-danger/30 bg-danger/10", className)} {...props}>
      <Badge tone="danger">{"\u062e\u0637\u0627"}</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mt-2 text-ql-body text-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </Card>
  );
}

export type StatusBadgeProps = BadgeProps & {
  status?: "active" | "pending" | "approved" | "rejected" | "overdue" | "ended";
};

export function StatusBadge({
  status = "pending",
  tone,
  ...props
}: StatusBadgeProps) {
  const statusTone: Record<NonNullable<StatusBadgeProps["status"]>, Tone> = {
    active: "success",
    pending: "warning",
    approved: "success",
    rejected: "danger",
    overdue: "danger",
    ended: "neutral"
  };

  return <Badge tone={tone ?? statusTone[status]} {...props} />;
}

export type ConfirmationSheetProps = OverlayPlaceholderProps & {
  confirmAction?: ReactNode;
  cancelAction?: ReactNode;
};

export function ConfirmationSheet({
  cancelAction,
  children,
  confirmAction,
  footer,
  ...props
}: ConfirmationSheetProps) {
  return (
    <Sheet
      footer={
        footer ?? (
          <div className="grid grid-cols-2 gap-3">
            {cancelAction}
            {confirmAction}
          </div>
        )
      }
      {...props}
    >
      {children}
    </Sheet>
  );
}

export type PageHeaderProps = HTMLAttributes<HTMLElement> & {
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

export function PageHeader({
  action,
  className,
  description,
  kicker,
  title,
  ...props
}: PageHeaderProps) {
  return (
    <header className={cn("space-y-3", className)} {...props}>
      {kicker ? <p className="text-ql-body font-medium text-accent">{kicker}</p> : null}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <h1 className="font-heading text-ql-title text-foreground">{title}</h1>
          {description ? (
            <p className="text-ql-body text-secondary">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </header>
  );
}

