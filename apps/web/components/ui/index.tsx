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
        "inline-flex items-center justify-center rounded-control font-semibold shadow-soft transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "min-h-10 px-3 text-ql-meta" : "min-h-control px-4 text-ql-body",
        variant === "primary" && "bg-action text-white hover:bg-action/90",
        variant === "secondary" &&
          "border border-border bg-surface text-foreground hover:border-action/35 hover:bg-surface-soft",
        variant === "ghost" &&
          "bg-transparent text-secondary shadow-none hover:bg-surface-soft hover:text-foreground",
        variant === "danger" && "bg-danger text-white hover:bg-danger/90",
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
        "ql-control-surface min-h-control w-full rounded-control border border-border bg-elevated px-3 text-right text-ql-body text-foreground shadow-soft outline-none transition-colors placeholder:text-muted focus:border-action focus:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-60",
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
        "ql-control-surface min-h-24 w-full resize-y rounded-control border border-border bg-elevated px-3 py-3 text-right text-ql-body text-foreground shadow-soft outline-none transition-colors placeholder:text-muted focus:border-action focus:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-60",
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
        "ql-glass-card ql-glass-hover w-full rounded-card border border-border/90 bg-surface p-card shadow-surface transition-colors",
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
        "inline-flex min-h-6 items-center rounded-badge border px-2.5 text-ql-badge",
        tone === "neutral" &&
          "ql-badge-surface border-border bg-surface-soft text-secondary",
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
        "ql-glass-card flex gap-1 overflow-x-auto rounded-card border border-border/80 bg-surface p-1 shadow-soft",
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
            tab.value === activeValue && "bg-action text-white shadow-soft",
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
    <div className="fixed inset-0 z-50 flex items-end bg-slate-950/35 p-page">
      <section
        className={cn(
          "ql-glass-card w-full rounded-card border border-border bg-surface p-4 shadow-surface",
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
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 p-page">
      <section
        className={cn(
          "ql-glass-card w-full max-w-md rounded-card border border-border bg-surface p-4 shadow-surface",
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
        "ql-glass-card rounded-card border p-card shadow-surface",
        tone === "neutral" && "border-border bg-surface",
        tone === "accent" && "border-accent/20 bg-accent/5",
        tone === "success" && "border-success/20 bg-success/5",
        tone === "warning" && "border-warning/20 bg-warning/5",
        tone === "danger" && "border-danger/20 bg-danger/5",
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
      {action ? <div className="mt-3">{action}</div> : null}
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
    <Card className={cn("border-warning/25 bg-warning/5", className)} {...props}>
      <Badge tone="warning">{"\u0642\u0641\u0644 \u0634\u062f\u0647"}</Badge>
      <p className="mt-2 text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mt-2 text-ql-body text-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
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
        "ql-glass-card animate-pulse rounded-card border border-border/60 bg-surface-soft shadow-soft",
        className ?? "h-20 w-full"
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
    <Card className={cn("border-danger/25 bg-danger/5", className)} {...props}>
      <Badge tone="danger">{"\u062e\u0637\u0627"}</Badge>
      <p className="mt-3 text-ql-card-title text-foreground">{title}</p>
      {description ? (
        <p className="mt-2 text-ql-body text-secondary">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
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
    <header className={cn("space-y-2", className)} {...props}>
      {kicker ? <p className="text-ql-meta font-semibold text-accent">{kicker}</p> : null}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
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

