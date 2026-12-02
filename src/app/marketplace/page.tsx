import type { Metadata } from "next";
import { SimplePage } from "@/components/simple-page";

export const metadata: Metadata = { title: "Marketplace" };

export default function Marketplace() {
  return (
    <SimplePage title="Marketplace">
      <p>Coming soon</p>
    </SimplePage>
  );
}
