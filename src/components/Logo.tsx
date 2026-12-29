"use client";

/**
 * RENTANDBUY wordmark — recreated from the official logo:
 * "Renta" in brand blue, "ndBuy" in dark grey, with the signature
 * upward arrow sweeping through the "a". Rendered as inline SVG so it
 * uses the site's Poppins font and stays razor-sharp at any size.
 */
export default function Logo({ light = false, className = "h-10 w-auto" }: { light?: boolean; className?: string }) {
  const blue = light ? "#7DD3FC" : "#1E5AA8";
  const dark = light ? "#FFFFFF" : "#3D4145";
  return (
    <svg viewBox="0 0 600 150" className={className} role="img" aria-label="RentandBuy logo" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="112" fontFamily="Poppins, Inter, sans-serif" fontWeight={800} fontSize={104} letterSpacing={-2}>
        <tspan fill={blue}>Renta</tspan>
        <tspan fill={dark}>ndBuy</tspan>
      </text>
      {/* signature arrow through the "a" */}
      <path d="M 268 100 C 282 86, 294 72, 310 56" stroke={dark} strokeWidth={11} fill="none" strokeLinecap="round" />
      <polygon points="310,42 326,42 326,58" fill={dark} />
    </svg>
  );
}
