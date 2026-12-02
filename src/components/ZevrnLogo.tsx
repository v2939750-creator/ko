import React from 'react';

export function ZevrnLogo({
  className = 'text-zinc-950',
  size = 'md',
}: {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 18 : size === 'lg' ? 28 : 22;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="1.5" y="1.5" width="29" height="29" stroke="currentColor" strokeWidth="2.2" />
        <path d="M8 9H24L9.5 23H24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
      </svg>
      <span className={`font-display font-bold tracking-[0.18em] leading-none ${textSize}`}>
        ZEVRN
      </span>
    </span>
  );
}

export function GarmentFallback({ title }: { title: string }) {
  return (
    <div className="w-full h-full bg-gradient-to-br from-zinc-200 via-zinc-100 to-zinc-300 flex flex-col items-center justify-center p-6 text-center text-zinc-600">
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="mb-3 opacity-70">
        <path
          d="M15 8L8 14L12 21L16 18V40H32V18L36 21L40 14L33 8C30 11 18 11 15 8Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-xs font-medium tracking-wider uppercase text-zinc-700">{title}</span>
    </div>
  );
}

export function SafeProductImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <GarmentFallback title={alt} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
