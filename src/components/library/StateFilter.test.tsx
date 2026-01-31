/**
 * StateFilter – Unit tests
 *
 * Tests select rendering, value display, and onChange when option selected.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { StateFilter } from "./StateFilter";

describe("StateFilter", () => {
  describe("Rendering", () => {
    it("should render trigger with aria-label", () => {
      renderWithProviders(<StateFilter value="all" onChange={vi.fn()} />);
      expect(screen.getByRole("combobox", { name: "Filtruj po stanie" })).toBeInTheDocument();
    });

    it("should display current state label when value is set", () => {
      renderWithProviders(<StateFilter value="learning" onChange={vi.fn()} />);
      expect(screen.getByText("W nauce")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onChange when user selects an option", async () => {
      const onChange = vi.fn();
      renderWithProviders(<StateFilter value="all" onChange={onChange} />);
      await userEvent.click(screen.getByRole("combobox"));
      const option = await screen.findByRole("option", { name: "Nowe" });
      await userEvent.click(option);
      expect(onChange).toHaveBeenCalledWith("new");
    });
  });
});
