import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PayButton } from "@/components/PayButton";
import { calculateBMI, calculateDiscount } from "@/utils";

describe("zero-division-safe billing and clinical math", () => {
  it("guards calculateDiscount against zero total amount", () => {
    const result = calculateDiscount({ amount: 0, discount: 0 });
    expect(result.discountPercentage).toBe(0);
    expect(result.finalAmount).toBe(0);
    expect(Number.isNaN(result.discountPercentage)).toBe(false);
  });

  it("guards calculateBMI against zero or negative height", () => {
    expect(calculateBMI(70, 0).bmi).toBe(0);
    expect(calculateBMI(70, -170).bmi).toBe(0);
    expect(calculateBMI(0, 170).bmi).toBe(0);
    expect(calculateBMI(70, 175).bmi).toBeCloseTo(22.86, 2);
  });
});

describe("PayButton hardening", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const samplePayment = {
    id: "pay-42",
    total_amount: 1200,
    discount: 200,
    amount_paid: 0,
    receipt_number: "RCPT-42",
    patient: {
      first_name: "Jane",
      last_name: "Doe",
      phone: "09171234567",
      email: "jane@example.com",
    },
  };

  it("formats balance with clean UTF-8 ₱ symbol and no raw card inputs", () => {
    render(<PayButton payment={samplePayment} />);

    expect(screen.getByText(/Pay Now — ₱1000\.00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Pay Now/i }));
    fireEvent.click(screen.getByRole("button", { name: /Hosted Card Checkout/i }));

    expect(screen.queryByPlaceholderText(/XXXX XXXX XXXX XXXX/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("123")).not.toBeInTheDocument();
    expect(screen.getByText(/PayMongo's secure hosted checkout/i)).toBeInTheDocument();
  });

  it("shows inline error alert when payment API returns non-OK", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Gateway unavailable" }), {
        status: 502,
      })
    );

    render(<PayButton payment={samplePayment} />);
    fireEvent.click(screen.getByRole("button", { name: /Pay Now/i }));
    fireEvent.click(screen.getByRole("button", { name: /GrabPay/i }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to Secure Checkout/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Gateway unavailable");
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/payments/createCheckoutSession",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"paymentMethod":"grab_pay"'),
      })
    );
  });
});
