import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const setThemeMock = vi.fn();
let currentTheme = "light";

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: currentTheme,
    setTheme: setThemeMock,
  }),
}));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: ReactNode }) => (
    <div role="menu">{children}</div>
  ),
  DropdownMenuItem: ({
    children,
    onClick,
    className,
  }: {
    children: ReactNode;
    onClick?: () => void;
    className?: string;
  }) => (
    <button type="button" role="menuitem" onClick={onClick} className={className}>
      {children}
    </button>
  ),
}));

import { ModeToggle } from "@/components/mode-toggle";

describe("ModeToggle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentTheme = "light";
  });

  it("switches between light, dark, and system themes", () => {
    render(<ModeToggle />);

    fireEvent.click(screen.getByRole("menuitem", { name: /Dark/i }));
    expect(setThemeMock).toHaveBeenCalledWith("dark");

    fireEvent.click(screen.getByRole("menuitem", { name: /Light/i }));
    expect(setThemeMock).toHaveBeenCalledWith("light");

    fireEvent.click(screen.getByRole("menuitem", { name: /System/i }));
    expect(setThemeMock).toHaveBeenCalledWith("system");
  });

  it("does not hardcode text-white on theme menu items", () => {
    render(<ModeToggle />);
    const items = screen.getAllByRole("menuitem");
    for (const item of items) {
      expect(item.className).not.toContain("text-white");
    }
  });
});
