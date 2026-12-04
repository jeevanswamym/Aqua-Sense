"use client";

import { AquaSenseProvider } from "@/components/AquaSenseProvider";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  return (
    <AquaSenseProvider>
      <Dashboard />
    </AquaSenseProvider>
  );
}
