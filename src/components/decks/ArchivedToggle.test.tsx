/**
 * ArchivedToggle – Unit tests
 *
 * Tests checkbox rendering, label, and onCheckedChange callback.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { ArchivedToggle } from "./ArchivedToggle";

describe("ArchivedToggle", () => {
  describe("Rendering", () => {
    it("should render checkbox with label", () => {
      renderWithProviders(<ArchivedToggle checked={false} onCheckedChange={vi.fn()} />);
      expect(screen.getByRole("checkbox", { name: /Pokaż zarchiwizowane/i })).toBeInTheDocument();
      expect(screen.getByText("Pokaż zarchiwizowane")).toBeInTheDocument();
    });

    it("should show checked state when checked is true", () => {
      renderWithProviders(<ArchivedToggle checked={true} onCheckedChange={vi.fn()} />);
      expect(screen.getByRole("checkbox")).toBeChecked();
    });

    it("should show unchecked state when checked is false", () => {
      renderWithProviders(<ArchivedToggle checked={false} onCheckedChange={vi.fn()} />);
      expect(screen.getByRole("checkbox")).not.toBeChecked();
    });
  });

  describe("User interactions", () => {
    it("should call onCheckedChange when checkbox is clicked", async () => {
      const onCheckedChange = vi.fn();
      renderWithProviders(<ArchivedToggle checked={false} onCheckedChange={onCheckedChange} />);
      await userEvent.click(screen.getByRole("checkbox"));
      expect(onCheckedChange).toHaveBeenCalled();
    });
  });
});
