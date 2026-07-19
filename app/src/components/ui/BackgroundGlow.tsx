export default function BackgroundGlow() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden>
      {/* Teal AI glow — top right */}
      <div className="absolute -top-24 -right-16 w-[480px] h-[480px] rounded-full bg-brand-teal/20 blur-[110px] animate-float-slow" />
      {/* Cyan wash — bottom left */}
      <div
        className="absolute -bottom-28 -left-20 w-[420px] h-[420px] rounded-full bg-brand-cyan/15 blur-[100px] animate-float-slow"
        style={{ animationDelay: "2.5s" }}
      />
      {/* Soft amber print-light — mid */}
      <div className="absolute top-[42%] left-[55%] w-[280px] h-[280px] rounded-full bg-brand-amber/10 blur-[90px]" />
      {/* Paper grain hint */}
      <div
        className="absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
