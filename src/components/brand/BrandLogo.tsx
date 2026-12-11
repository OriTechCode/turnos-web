import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  subtitle?: string;
}

export function BrandLogo({
  className,
  size = "md",
  showWordmark = true,
  subtitle,
}: BrandLogoProps) {
  const iconDims =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const textSize =
    size === "sm" ? "text-lg" : size === "lg" ? "text-2xl" : "text-xl";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className={cn(iconDims, "shrink-0")}
        aria-hidden="true"
      >
        <rect x="2" y="2" width="60" height="60" rx="15" fill="#4F46E5" />
        <rect x="13" y="15" width="38" height="36" rx="7" fill="#FFFFFF" />
        <path
          d="M13 22C13 18.134 16.134 15 20 15H44C47.866 15 51 18.134 51 22V25H13V22Z"
          fill="#0D9488"
        />
        <rect
          x="20"
          y="10"
          width="5"
          height="9"
          rx="2.5"
          fill="#FFFFFF"
          stroke="#4F46E5"
          strokeWidth="1.5"
        />
        <rect
          x="39"
          y="10"
          width="5"
          height="9"
          rx="2.5"
          fill="#FFFFFF"
          stroke="#4F46E5"
          strokeWidth="1.5"
        />
        <path
          d="M29 29H35V35H41V41H35V47H29V41H23V35H29V29Z"
          fill="#4F46E5"
        />
        <path
          d="M13 38H25L28 33L32 43L35.5 36L38 38H51"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className={cn("font-bold tracking-tight", textSize)}>
            <span className="text-foreground">Turno</span>
            <span className="text-indigo-600 dark:text-indigo-400">Salud</span>
          </span>
          {subtitle && (
            <span className="text-[11px] font-medium text-muted-foreground mt-0.5">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
