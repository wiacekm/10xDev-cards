/**
 * SortDropdown – Unit tests
 *
 * Tests select rendering, current value display, and onChange when option selected.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { SortDropdown } from "./SortDropdown";

describe("SortDropdown", () => {
  describe("Rendering", () => {
    it("should render trigger with aria-label", () => {
      renderWithProviders(<SortDropdown value="created_at:desc" onChange={vi.fn()} />);
      expect(screen.getByRole("combobox", { name: "Sortowanie" })).toBeInTheDocument();
    });

    it("should display current sort option label when value is set", () => {
      renderWithProviders(<SortDropdown value="created_at:desc" onChange={vi.fn()} />);
      expect(screen.getByText("Utworzone (najnowsze)")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onChange when user selects a different option", async () => {
      const onChange = vi.fn();
      renderWithProviders(<SortDropdown value="created_at:desc" onChange={onChange} />);
      await userEvent.click(screen.getByRole("combobox"));
      const option = await screen.findByRole("option", { name: "Utworzone (najstarsze)" });
      await userEvent.click(option);
      expect(onChange).toHaveBeenCalledWith("created_at:asc");
    });
  });
});
