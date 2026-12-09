"use client";

import NextImage from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function MobileAuthHeader() {
  return (
    <div className="mb-5 flex flex-col items-center gap-2 lg:hidden">
      <div className="flex w-full justify-start">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-brown-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
      </div>
      <Link href="/" className="group no-underline" aria-label="GL Bajaj Training and Placement Home">
        <div className="relative h-20 w-[104px] transition-transform duration-500 group-hover:scale-105 sm:h-24 sm:w-[120px]">
          <NextImage
            src="/glbitm-logo.png"
            alt="GL Bajaj logo"
            fill
            sizes="120px"
            className="object-contain"
            priority
          />
        </div>
      </Link>
    </div>
  );
}
