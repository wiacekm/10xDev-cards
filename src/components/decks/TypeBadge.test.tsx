/**
 * TypeBadge – Unit tests
 *
 * Tests rendering of deck type badge (manual/dynamic) with correct labels.
 */

import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { TypeBadge } from "./TypeBadge";

describe("TypeBadge", () => {
  describe("Rendering", () => {
    it("should render manual type label", () => {
      renderWithProviders(<TypeBadge type="manual" />);
      expect(screen.getByText("Ręczna")).toBeInTheDocument();
    });

    it("should render dynamic type label", () => {
      renderWithProviders(<TypeBadge type="dynamic" />);
      expect(screen.getByText("Dynamiczna")).toBeInTheDocument();
    });
  });
});
