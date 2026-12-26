import { describe, expect, it } from "vitest";
import { getInitials } from "@/utils";

describe("getInitials", () => {
  it("strips leading Dr. or Dr honorifics before computing initials", () => {
    expect(getInitials("Dr. Elena Reyes")).toBe("ER");
    expect(getInitials("Dr Daniel Ocampo")).toBe("DO");
    expect(getInitials("dr.   Maria   Santos")).toBe("MS");
  });

  it("handles regular names, single names, and empty input", () => {
    expect(getInitials("Juan Dela Cruz")).toBe("JD");
    expect(getInitials("  Juan   Santos ")).toBe("JS");
    expect(getInitials("Alice")).toBe("A");
    expect(getInitials("")).toBe("");
    expect(getInitials("Dr.")).toBe("D");
  });
});
