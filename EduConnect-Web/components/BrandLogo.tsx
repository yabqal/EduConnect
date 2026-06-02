"use client";

import Image from "next/image";

export default function BrandLogo({ className = "", size = 40 }: { className?: string; size?: number }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <Image src="/educonnectlogo.png" alt="EduConnect" width={size} height={size} priority className="h-full w-full object-contain" />
    </div>
  );
}
