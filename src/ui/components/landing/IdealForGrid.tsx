import type { ReactNode } from "react";

interface IdealForItem {
  label: string;
  icon: ReactNode;
}

interface IdealForGridProps {
  title?: string;
  items: IdealForItem[];
  variant?: "grey" | "white";
}

export function IdealForGrid({
  title = "Ideales para:",
  items,
  variant = "grey",
}: IdealForGridProps) {
  return (
    <div
      className={
        variant === "grey"
          ? "mt-8 bg-slate-50 py-7 sm:py-8"
          : "mt-8 bg-white py-7 sm:py-8"
      }
    >
      <p className="mb-5 text-center text-sm font-semibold text-slate-800 sm:text-base">
        {title}
      </p>
      <div className="mx-auto flex max-w-[1100px] flex-wrap items-start justify-center gap-x-5 gap-y-6 px-4 sm:gap-x-8 lg:gap-x-10">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex w-[7rem] flex-col items-center gap-2 text-center sm:w-28 lg:w-32"
          >
            <div className="flex h-12 w-12 items-center justify-center text-brand-600 sm:h-14 sm:w-14 [&_svg]:h-9 [&_svg]:w-9 sm:[&_svg]:h-10 sm:[&_svg]:w-10">
              {item.icon}
            </div>
            <span className="text-xs leading-snug text-slate-700 sm:text-sm">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
          <svg
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
            fill="currentColor"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function CheckItem({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-3 text-sm text-slate-800">
      <svg
        className="h-4 w-4 shrink-0 text-brand-600"
        fill="currentColor"
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
          clipRule="evenodd"
        />
      </svg>
      {label}
    </li>
  );
}
