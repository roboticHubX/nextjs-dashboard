import { inter } from '@/app/ui/fonts';
import Image from 'next/image';

interface SrokTechLogoProps {
  /** 'inline': logo beside text. 'stacked': logo centered above text. */
  layout?: 'inline' | 'stacked';
}

export default function SrokTechLogo({ layout = 'stacked' }: SrokTechLogoProps) {
  const direction = layout === 'inline' ? 'flex-row' : 'flex-col';

  return (
    <div
      className={`${inter.className} flex ${direction} items-center gap-2 leading-none text-white`}
    >
      <Image
        src="/sroktech-logo.png"
        alt="SrokTech logo"
        width={48}
        height={52}
        className="h-12 w-auto"
      />
      <p className="text-[44px]">SrokTech</p>
    </div>
  );
}
