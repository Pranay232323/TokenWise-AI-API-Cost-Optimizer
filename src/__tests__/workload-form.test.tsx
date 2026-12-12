import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { WorkloadForm } from "@/components/workload/WorkloadForm";
import { WORKLOAD_STORAGE_KEY } from "@/lib/storage";

describe("WorkloadForm integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("adds and removes multiple workload entries", async () => {
    render(<WorkloadForm />);

    expect(screen.getAllByText(/Untitled Workload/i)).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: /add another workload/i })
    );

    await waitFor(() => {
      expect(screen.getAllByText(/Untitled Workload/i)).toHaveLength(2);
    });

    fireEvent.click(
      screen.getByRole("button", { name: /remove workload 2/i })
    );

    await waitFor(() => {
      expect(screen.getAllByText(/Untitled Workload/i)).toHaveLength(1);
    });
  });

  it("populates provider-specific models and validates required fields on submit", async () => {
    render(<WorkloadForm />);

    const modelSelect = screen.getByLabelText(/current ai model/i);
    expect(modelSelect).toBeDisabled();

    const providerSelect = screen.getByLabelText(/ai provider/i);
    fireEvent.change(providerSelect, { target: { value: "openai" } });

    await waitFor(() => {
      expect(screen.getByLabelText(/current ai model/i)).not.toBeDisabled();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /validate & save workloads/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/workload name is required\./i)).toBeInTheDocument();
      expect(screen.getByText(/please select an ai model\./i)).toBeInTheDocument();
      expect(screen.getByText(/monthly requests is required\./i)).toBeInTheDocument();
    });
  });

  it("shows validation errors for negative requests and invalid percentages", async () => {
    render(<WorkloadForm />);

    fireEvent.change(screen.getByLabelText(/workload name/i), {
      target: { value: "Support Bot" },
    });
    fireEvent.change(screen.getByLabelText(/ai provider/i), {
      target: { value: "anthropic" },
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/current ai model/i)).not.toBeDisabled();
    });
    fireEvent.change(screen.getByLabelText(/current ai model/i), {
      target: { value: "claude-sonnet-4" },
    });
    fireEvent.change(screen.getByLabelText(/monthly requests/i), {
      target: { value: "-50" },
    });
    fireEvent.change(screen.getByLabelText(/avg input tokens/i), {
      target: { value: "500" },
    });
    fireEvent.change(screen.getByLabelText(/avg output tokens/i), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByLabelText(/repeated input prefix/i), {
      target: { value: "120" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /validate & save workloads/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/monthly requests must be greater than 0\./i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/percentage must be between 0 and 100\./i)
      ).toBeInTheDocument();
    });
  });

  it("recovers safely when localStorage contains malformed data", async () => {
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, "{broken-json");

    render(<WorkloadForm />);

    await waitFor(() => {
      expect(
        screen.getByText(/previously saved browser data was malformed/i)
      ).toBeInTheDocument();
    });
  });

  it("persists and restores valid workloads across remounts and clears saved data", async () => {
    const { unmount } = render(<WorkloadForm />);

    fireEvent.click(
      screen.getByRole("button", { name: /load example workloads/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/example workloads loaded\./i)
      ).toBeInTheDocument();
      expect(window.localStorage.getItem(WORKLOAD_STORAGE_KEY)).not.toBeNull();
    });

    unmount();

    render(<WorkloadForm />);

    await waitFor(() => {
      expect(
        screen.getByDisplayValue(/Example: Customer Support Chatbot/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /clear saved data/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/saved browser data has been cleared\./i)
      ).toBeInTheDocument();
      expect(window.localStorage.getItem(WORKLOAD_STORAGE_KEY)).toBeNull();
    });
  });
});
