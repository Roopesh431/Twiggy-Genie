export function DeliveryScooterAnimation({
  className = "h-24 w-40",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Moving road dashes */}
      <g className="animate-road">
        <rect x="8" y="94" width="24" height="4" rx="2" fill="#FED7AA" />
        <rect x="48" y="94" width="24" height="4" rx="2" fill="#FDBA74" />
        <rect x="88" y="94" width="24" height="4" rx="2" fill="#FED7AA" />
        <rect x="128" y="94" width="24" height="4" rx="2" fill="#FDBA74" />
        <rect x="168" y="94" width="24" height="4" rx="2" fill="#FED7AA" />
      </g>

      {/* Speed wind lines */}
      <path
        d="M14 48H34M8 58H26"
        stroke="#FB923C"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Scooter & Rider */}
      <g className="animate-scooter">
        {/* Delivery Bag */}
        <rect
          x="36"
          y="38"
          width="30"
          height="24"
          rx="6"
          fill="#EA580C"
          stroke="#9A3412"
          strokeWidth="2"
        />
        <path d="M42 46H60" stroke="#FED7AA" strokeWidth="2.5" strokeLinecap="round" />

        {/* Scooter Body */}
        <path
          d="M42 66H98C105 66 111 71 114 77H126C128 65 120 50 110 46L104 34H116"
          stroke="#F97316"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M52 66C52 58 62 56 76 56H94C102 56 106 62 106 70H52V66Z"
          fill="#FB923C"
        />

        {/* Rider */}
        <circle cx="90" cy="27" r="9" fill="#1E293B" />
        <path
          d="M84 24C86 19 95 19 97 25H84Z"
          fill="#F97316"
        />
        <path
          d="M86 38L78 55H94L104 42"
          stroke="#0F172A"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Headlight glow */}
        <circle cx="118" cy="48" r="4" fill="#FEF08A" />
        <path d="M122 46L144 40V56L122 50Z" fill="#FEF08A" opacity="0.35" />

        {/* Rear Wheel */}
        <g className="animate-wheel">
          <circle cx="56" cy="80" r="12" fill="#1E293B" />
          <circle cx="56" cy="80" r="6" fill="#E2E8F0" />
          <path d="M56 74V86M50 80H62" stroke="#64748B" strokeWidth="1.5" />
        </g>

        {/* Front Wheel */}
        <g className="animate-wheel">
          <circle cx="122" cy="80" r="12" fill="#1E293B" />
          <circle cx="122" cy="80" r="6" fill="#E2E8F0" />
          <path d="M122 74V86M116 80H128" stroke="#64748B" strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  );
}

export function OrderPlacedAnimation({
  className = "h-24 w-36",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
      <circle cx="70" cy="50" r="38" fill="#FFEDD5" opacity="0.8" />
      <g className="animate-float">
        <rect x="44" y="20" width="52" height="62" rx="10" fill="#FFFFFF" stroke="#F97316" strokeWidth="3" />
        <path d="M54 36H86M54 48H78M54 60H70" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="88" cy="68" r="13" fill="#22C55E" />
        <path d="M82 68L86 72L94 64" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function OrderAcceptedAnimation({
  className = "h-24 w-36",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
      <circle cx="70" cy="52" r="38" fill="#FEF3C7" opacity="0.8" />
      <g className="animate-scooter">
        {/* Chef Hat */}
        <path
          d="M46 52C40 52 36 46 38 40C40 34 46 32 52 33C55 24 63 20 70 20C77 20 85 24 88 33C94 32 100 34 102 40C104 46 100 52 94 52V68H46V52Z"
          fill="#FFFFFF"
          stroke="#EA580C"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="46" y="64" width="48" height="10" rx="4" fill="#F97316" />
        <circle cx="104" cy="28" r="4" fill="#F59E0B" />
        <circle cx="36" cy="30" r="3" fill="#FB923C" />
      </g>
    </svg>
  );
}

export function OrderPreparingAnimation({
  className = "h-24 w-36",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
      <circle cx="70" cy="56" r="36" fill="#FFEDD5" opacity="0.75" />
      {/* Rising Steam */}
      <path d="M52 36C52 30 56 28 54 22" stroke="#F97316" strokeWidth="3" strokeLinecap="round" className="animate-steam-1" />
      <path d="M70 32C70 26 74 24 72 18" stroke="#FB923C" strokeWidth="3" strokeLinecap="round" className="animate-steam-2" />
      <path d="M88 36C88 30 92 28 90 22" stroke="#F97316" strokeWidth="3" strokeLinecap="round" className="animate-steam-3" />
      {/* Tossing Pan */}
      <g className="animate-float">
        <circle cx="58" cy="48" r="4.5" fill="#22C55E" />
        <circle cx="71" cy="44" r="5" fill="#FACC15" />
        <circle cx="83" cy="49" r="4" fill="#EF4444" />
        <path d="M40 56H100C100 71 88 80 70 80C52 80 40 71 40 56Z" fill="#1E293B" />
        <path d="M100 58L122 52" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
      </g>
      {/* Flame */}
      <path d="M62 88C62 84 66 82 70 86C74 82 78 84 78 88C78 92 74 94 70 94C66 94 62 92 62 88Z" fill="#F97316" />
    </svg>
  );
}

export function OrderDeliveredAnimation({
  className = "h-24 w-36",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
      <circle cx="70" cy="52" r="38" fill="#DCFCE7" opacity="0.85" />
      <g className="animate-float">
        <rect x="44" y="38" width="52" height="40" rx="8" fill="#16A34A" />
        <path d="M44 50H96" stroke="#86EFAC" strokeWidth="3" />
        <circle cx="70" cy="58" r="11" fill="#FFFFFF" />
        <path d="M64 58L68 62L76 54" stroke="#16A34A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M36 28L38 33L43 35L38 37L36 42L34 37L29 35L34 33L36 28Z" fill="#F59E0B" />
        <path d="M104 24L106 29L111 31L106 33L104 38L102 33L97 31L102 29L104 24Z" fill="#F97316" />
      </g>
    </svg>
  );
}

export function OrderStageAnimation({
  status,
  className = "h-24 w-40",
}: {
  status: string;
  className?: string;
}) {
  switch (status) {
    case "placed":
      return <OrderPlacedAnimation className={className} />;
    case "accepted":
      return <OrderAcceptedAnimation className={className} />;
    case "preparing":
      return <OrderPreparingAnimation className={className} />;
    case "out_for_delivery":
      return <DeliveryScooterAnimation className={className} />;
    case "delivered":
      return <OrderDeliveredAnimation className={className} />;
    default:
      return <OrderPlacedAnimation className={className} />;
  }
}

export function LoginHeroAnimation({
  className = "h-56 w-56",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 220 220" fill="none" className={className} aria-hidden="true">
      <circle cx="110" cy="112" r="88" fill="#FFEDD5" opacity="0.7" />
      <circle cx="110" cy="112" r="68" fill="#FED7AA" opacity="0.45" />

      {/* Floating Phone / Auth Card */}
      <g className="animate-float">
        <rect
          x="56"
          y="34"
          width="108"
          height="152"
          rx="20"
          fill="#FFFFFF"
          stroke="#F97316"
          strokeWidth="3.5"
        />
        <rect x="92" y="44" width="36" height="5" rx="2.5" fill="#E2E8F0" />

        {/* Avatar */}
        <circle cx="110" cy="80" r="18" fill="#FFEDD5" />
        <circle cx="110" cy="75" r="7" fill="#EA580C" />
        <path d="M97 92C99 86 121 86 123 92" stroke="#EA580C" strokeWidth="3.5" strokeLinecap="round" />

        {/* Input bars */}
        <rect x="72" y="108" width="76" height="12" rx="6" fill="#F1F5F9" />
        <rect x="72" y="128" width="76" height="12" rx="6" fill="#F1F5F9" />
        <rect x="72" y="148" width="76" height="18" rx="9" fill="url(#loginBtnGrad)" />
        <path d="M98 157H122" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Floating Security Shield Badge */}
      <g className="animate-scooter">
        <circle cx="164" cy="74" r="20" fill="#10B981" />
        <path
          d="M156 74L162 80L173 68"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparkles */}
      <path d="M42 62L45 69L52 72L45 75L42 82L39 75L32 72L39 69L42 62Z" fill="#F59E0B" />
      <path d="M174 148L176 153L181 155L176 157L174 162L172 157L167 155L172 153L174 148Z" fill="#F97316" />

      <defs>
        <linearGradient id="loginBtnGrad" x1="72" y1="148" x2="148" y2="166" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F97316" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function GenieFoodBowlAnimation({
  className = "h-24 w-24",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Soft Glow */}
      <circle cx="60" cy="64" r="44" fill="#FFEDD5" opacity="0.7" />

      {/* Rising Steam */}
      <path
        d="M44 36C44 30 48 28 46 22"
        stroke="#F97316"
        strokeWidth="3"
        strokeLinecap="round"
        className="animate-steam-1"
      />
      <path
        d="M60 32C60 26 64 24 62 18"
        stroke="#FB923C"
        strokeWidth="3"
        strokeLinecap="round"
        className="animate-steam-2"
      />
      <path
        d="M76 36C76 30 80 28 78 22"
        stroke="#F97316"
        strokeWidth="3"
        strokeLinecap="round"
        className="animate-steam-3"
      />

      {/* Floating Food Cloche / Bowl */}
      <g className="animate-float">
        {/* Toppings */}
        <circle cx="48" cy="54" r="6" fill="#22C55E" />
        <circle cx="62" cy="51" r="7" fill="#FACC15" />
        <circle cx="74" cy="54" r="5" fill="#EF4444" />

        {/* Bowl */}
        <path
          d="M28 58H92C92 78 78 90 60 90C42 90 28 78 28 58Z"
          fill="url(#bowlGrad)"
        />
        <rect x="24" y="54" width="72" height="7" rx="3.5" fill="#EA580C" />
        <rect x="44" y="90" width="32" height="5" rx="2.5" fill="#C2410C" />

        {/* Sparkle */}
        <path
          d="M95 28L97 34L103 36L97 38L95 44L93 38L87 36L93 34L95 28Z"
          fill="#F59E0B"
        />
      </g>

      <defs>
        <linearGradient id="bowlGrad" x1="28" y1="58" x2="92" y2="90" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FB923C" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
    </svg>
  );
}
