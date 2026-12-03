import { privateMetadata } from "@/lib/seo";

// Pages below must not set their own robots value: it would replace this one.
export const metadata = privateMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
