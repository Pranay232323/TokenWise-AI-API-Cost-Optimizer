import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Header } from "@/components/layout/Header";
import { PlainEnglishIntakeSection } from "@/components/sections/PlainEnglishIntakeSection";

describe("Header & PlainEnglishIntakeSection", () => {
  it("toggles mobile navigation menu cleanly", () => {
    render(<Header />);

    const toggleButton = screen.getByRole("button", {
      name: /open navigation menu/i,
    });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggleButton);

    expect(
      screen.getByRole("button", { name: /close navigation menu/i })
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("navigation", { name: /mobile navigation/i })
    ).toBeInTheDocument();
  });

  it("shows honest Day 2 placeholder message when Extract Workloads with AI is clicked", () => {
    render(<PlainEnglishIntakeSection />);

    fireEvent.click(
      screen.getByRole("button", { name: /insert example text/i })
    );

    const textarea = screen.getByLabelText(
      /workload description/i
    ) as HTMLTextAreaElement;
    expect(textarea.value).toContain("40,000 chats per month");

    fireEvent.click(
      screen.getByRole("button", { name: /extract workloads with ai/i })
    );

    expect(
      screen.getByText(/ai workload extraction is coming in day 2/i)
    ).toBeInTheDocument();
  });
});
