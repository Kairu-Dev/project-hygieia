import { cn } from "@/lib/utils";
import { getInitials } from "@/utils";
import Image from "next/image";

export const ProfileImage = ({
  url,
  name,
  className,
  textClassName,
  bgColor,
}: {
  url?: string;
  name: string;
  className?: string;
  textClassName?: string;
  bgColor?: string;
}) => {
  if (url) {
    return (
      <Image
        src={url}
        alt={name}
        height={40}
        width={40}
        className={cn(
          "flex h-10 w-10 shrink-0 rounded-full border border-border object-cover md:hidden lg:block",
          className
        )}
      />
    );
  }

  if (name) {
    return (
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary md:hidden lg:flex",
          className
        )}
        style={bgColor ? { backgroundColor: bgColor, color: "#ffffff" } : undefined}
      >
        <span className={textClassName}>{getInitials(name)}</span>
      </div>
    );
  }

  return null;
};