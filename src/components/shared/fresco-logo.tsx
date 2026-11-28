import { cn } from "@/lib/utils";

type FrescoLogoProps = {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
};

const sizeMap = {
  sm: 36,
  md: 48,
  lg: 84,
} as const;

export function FrescoLogo({
  size = "md",
  showWordmark = false,
  className,
}: FrescoLogoProps) {
  const px = sizeMap[size];

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Fresco Barbería"
        className="shrink-0 drop-shadow-sm"
      >
        {/* Outer white ring & petrol brand badge */}
        <circle cx="60" cy="60" r="58" className="fill-card stroke-border" strokeWidth="2" />
        <circle cx="60" cy="60" r="54" className="fill-brand-deep" />

        {/* Inner aqua emblem circle */}
        <circle cx="60" cy="60" r="32" className="fill-brand-deep stroke-card/85" strokeWidth="1.5" />

        {/* Stylized ocean wave layers */}
        <path
          d="M30 66C34 44 52 30 76 34C64 38 56 49 56 64C56 76 64 86 76 90C50 93 33 82 30 66Z"
          className="fill-primary"
        />
        <path
          d="M41 68C44 50 58 38 78 40C68 45 62 54 62 66C62 76 69 84 79 88C57 90 43 81 41 68Z"
          className="fill-primary/70 stroke-card/70"
          strokeWidth="1.2"
        />
        <path
          d="M52 69C54 55 64 45 81 46C73 50 68 58 68 67C68 75 74 82 82 85C64 87 54 79 52 69Z"
          className="fill-brand-deep stroke-card/80"
          strokeWidth="1.2"
        />

        {/* Circular brand labels */}
        <defs>
          <path id="frescoTopArc" d="M 22,58 A 38,38 0 0,1 98,58" />
          <path id="frescoBottomArc" d="M 24,68 A 37,37 0 0,0 96,68" />
        </defs>
        <text
          className="fill-brand-deep-foreground text-[15px] font-extrabold tracking-[0.14em]"
          textAnchor="middle"
        >
          <textPath href="#frescoTopArc" startOffset="50%">
            FRESCO
          </textPath>
        </text>
        <text
          className="fill-brand-deep-foreground text-[9.5px] font-bold tracking-[0.16em]"
          textAnchor="middle"
        >
          <textPath href="#frescoBottomArc" startOffset="50%">
            BARBERÍA
          </textPath>
        </text>
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span className="text-base font-extrabold tracking-tight text-foreground">
            Fresco Barbería
          </span>
          <span className="text-xs font-medium text-brand-deep">
            VES · Villa María del Triunfo
          </span>
        </div>
      )}
    </div>
  );
}
