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

  it("inserts example description and validates empty submission client-side", () => {
    render(<PlainEnglishIntakeSection />);

    fireEvent.click(
      screen.getByRole("button", { name: /extract workloads with ai/i })
    );
    expect(
      screen.getByText(/please enter a plain-english description/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /insert example text/i })
    );

    const textarea = screen.getByLabelText(
      /workload description/i
    ) as HTMLTextAreaElement;
    expect(textarea.value).toContain("40,000 chats per month");
    expect(textarea.value).toContain("200,000 support tickets");
  });
});
