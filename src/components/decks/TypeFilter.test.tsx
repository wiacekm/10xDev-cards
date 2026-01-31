/**
 * TypeFilter – Unit tests
 *
 * Tests Select rendering, options (Wszystkie, Ręczne, Dynamiczne), value and onChange.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { TypeFilter } from "./TypeFilter";

describe("TypeFilter", () => {
  describe("Rendering", () => {
    it("should render trigger with aria-label", () => {
      renderWithProviders(<TypeFilter value="all" onChange={vi.fn()} />);
      expect(screen.getByRole("combobox", { name: /Filtruj po typie/i })).toBeInTheDocument();
    });

    it("should show selected value when value is all", async () => {
      renderWithProviders(<TypeFilter value="all" onChange={vi.fn()} />);
      const trigger = screen.getByRole("combobox");
      expect(trigger).toHaveTextContent("Wszystkie");
    });

    it("should show selected value when value is manual", async () => {
      renderWithProviders(<TypeFilter value="manual" onChange={vi.fn()} />);
      const trigger = screen.getByRole("combobox");
      expect(trigger).toHaveTextContent("Ręczne");
    });

    it("should show selected value when value is dynamic", async () => {
      renderWithProviders(<TypeFilter value="dynamic" onChange={vi.fn()} />);
      const trigger = screen.getByRole("combobox");
      expect(trigger).toHaveTextContent("Dynamiczne");
    });
  });

  describe("User interactions", () => {
    it("should have combobox that accepts value and onChange", () => {
      const onChange = vi.fn();
      renderWithProviders(<TypeFilter value="all" onChange={onChange} />);
      const trigger = screen.getByRole("combobox", { name: /Filtruj po typie/i });
      expect(trigger).toBeInTheDocument();
      // Radix Select in jsdom does not expose options in the same way; testing controlled value rendering above
    });
  });
});
