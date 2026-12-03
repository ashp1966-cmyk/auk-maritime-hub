import Image from "next/image";

export function Logo() {
  return (
    <Image
      src="/brand/auk-logo-header.png"
      alt="AUK Marine"
      width={309}
      height={247}
      loading="eager"
      className="h-12 w-auto rounded-md bg-white"
    />
  );
}
