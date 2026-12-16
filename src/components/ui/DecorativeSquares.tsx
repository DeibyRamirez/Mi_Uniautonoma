import { cn } from "@/lib/utils";

type Variant = "blue" | "orange" | "lavender";

interface Square {
  left: string;
  top: string;
  size: number;
  rotate?: number;
  radius?: number;
  opacity?: number;
}

const PALETTES: Record<Variant, string[]> = {
  blue: ["#8EC9FB", "#BBDEFD", "#5BAAF5", "#D9EEFF", "#79BCF9"],
  orange: ["#FFB25C", "#FFCB8A", "#F6A23B", "#FFE1B8", "#FFBD73"],
  lavender: ["#CBB9F0", "#E2D6FA", "#B39DE8", "#EFE8FC"],
};

const LAYOUTS: Record<Variant, Square[]> = {
  blue: [
    { left: "58%", top: "46%", size: 20, rotate: 12, opacity: 0.9 },
    { left: "76%", top: "36%", size: 14, rotate: -10, opacity: 0.75 },
    { left: "72%", top: "62%", size: 24, rotate: 6, opacity: 0.95 },
    { left: "88%", top: "56%", size: 12, rotate: 18, opacity: 0.8 },
    { left: "50%", top: "68%", size: 10, rotate: -8, opacity: 0.65 },
    { left: "64%", top: "78%", size: 16, rotate: 14, opacity: 0.85 },
    { left: "84%", top: "80%", size: 18, rotate: -12, opacity: 0.7 },
  ],
  orange: [
    { left: "62%", top: "18%", size: 26, rotate: 10, opacity: 0.95 },
    { left: "80%", top: "10%", size: 18, rotate: -8, opacity: 0.8 },
    { left: "86%", top: "32%", size: 40, rotate: 4, opacity: 0.95 },
    { left: "66%", top: "56%", size: 20, rotate: -12, opacity: 0.9 },
    { left: "78%", top: "68%", size: 16, rotate: 16, opacity: 0.8 },
    { left: "52%", top: "68%", size: 12, rotate: 8, opacity: 0.65 },
    { left: "90%", top: "60%", size: 14, rotate: -6, opacity: 0.75 },
  ],
  lavender: [
    { left: "64%", top: "18%", size: 22, rotate: 12, opacity: 0.9 },
    { left: "82%", top: "36%", size: 34, rotate: -8, opacity: 0.85 },
    { left: "68%", top: "64%", size: 18, rotate: 8, opacity: 0.75 },
    { left: "86%", top: "72%", size: 16, rotate: -14, opacity: 0.7 },
  ],
};

/** Mosaico decorativo de cuadritos de color, como en el prototipo Figma. */
export default function DecorativeSquares({
  variant = "blue",
  className,
}: {
  variant?: Variant;
  className?: string;
}) {
  const colors = PALETTES[variant];
  return (
    <span aria-hidden="true" className={cn("deco-squares", className)}>
      {LAYOUTS[variant].map((square, index) => (
        <span
          key={index}
          style={{
            left: square.left,
            top: square.top,
            width: square.size,
            height: square.size,
            borderRadius: square.radius ?? 3,
            opacity: square.opacity ?? 0.9,
            transform: `rotate(${square.rotate ?? 0}deg)`,
            background: colors[index % colors.length],
          }}
        />
      ))}
    </span>
  );
}
