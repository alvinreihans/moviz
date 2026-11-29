"use client";

import { Suspense, type ReactNode } from "react";
import { SWRConfig } from "swr";
import { NavTracker } from "@/lib/nav";
import { Footer } from "./Footer";
import { Gate } from "./Gate";
import { Navbar } from "./Navbar";
import { TabBar } from "./TabBar";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        revalidateOnFocus: false,
        revalidateIfStale: false,
        dedupingInterval: 10 * 60 * 1000,
        shouldRetryOnError: false,
      }}
    >
      <Suspense fallback={null}>
        <NavTracker />
      </Suspense>
      <Gate>
        <Navbar />
        {/* Reserve room for the phone tab bar so it never covers content. */}
        <div className="pb-[calc(4rem+env(safe-area-inset-bottom))] short-land:pb-[calc(3rem+env(safe-area-inset-bottom))] md:pb-0">
          {children}
          <Footer />
        </div>
        <TabBar />
      </Gate>
    </SWRConfig>
  );
}
