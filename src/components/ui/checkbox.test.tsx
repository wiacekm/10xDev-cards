import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { Checkbox } from "./checkbox";

describe("Checkbox", () => {
  describe("Rendering", () => {
    it("should render checkbox", () => {
      renderWithProviders(<Checkbox aria-label="Accept terms" />);
      const checkbox = screen.getByRole("checkbox", { name: /accept terms/i });
      expect(checkbox).toBeInTheDocument();
      expect(checkbox).toHaveAttribute("data-slot", "checkbox");
    });

    it("should render as unchecked by default", () => {
      renderWithProviders(<Checkbox aria-label="Check" />);
      expect(screen.getByRole("checkbox", { name: /check/i })).not.toBeChecked();
    });

    it("should render as checked when checked prop is true", () => {
      renderWithProviders(<Checkbox aria-label="Check" checked />);
      expect(screen.getByRole("checkbox", { name: /check/i })).toBeChecked();
    });

    it("should render as disabled", () => {
      renderWithProviders(<Checkbox aria-label="Check" disabled />);
      expect(screen.getByRole("checkbox", { name: /check/i })).toBeDisabled();
    });
  });

  describe("Interactions", () => {
    it("should call onCheckedChange when clicked", async () => {
      const user = userEvent.setup();
      const onCheckedChange = vi.fn();
      renderWithProviders(
        <Checkbox aria-label="Accept" onCheckedChange={onCheckedChange} />
      );
      await user.click(screen.getByRole("checkbox", { name: /accept/i }));
      expect(onCheckedChange).toHaveBeenCalledWith(true);
    });

    it("should not call onCheckedChange when disabled", async () => {
      const user = userEvent.setup();
      const onCheckedChange = vi.fn();
      renderWithProviders(
        <Checkbox aria-label="Accept" disabled onCheckedChange={onCheckedChange} />
      );
      await user.click(screen.getByRole("checkbox", { name: /accept/i }));
      expect(onCheckedChange).not.toHaveBeenCalled();
    });
  });

  describe("Accessibility", () => {
    it("should have role checkbox", () => {
      renderWithProviders(<Checkbox aria-label="Check" />);
      expect(screen.getByRole("checkbox")).toBeInTheDocument();
    });

    it("should support aria-label", () => {
      renderWithProviders(<Checkbox aria-label="Custom label" />);
      expect(screen.getByRole("checkbox", { name: /custom label/i })).toBeInTheDocument();
    });
  });
});
