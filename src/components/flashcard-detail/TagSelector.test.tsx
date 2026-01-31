/**
 * TagSelector – Unit tests
 *
 * Tests tag selection, display, add/remove, and loading state.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { TagSelector } from "./TagSelector";

const mockTags = [
  { id: "1", name: "JavaScript", is_active: true, created_at: "2024-01-01" },
  { id: "2", name: "React", is_active: true, created_at: "2024-01-01" },
  { id: "3", name: "Inactive", is_active: false, created_at: "2024-01-01" },
];

describe("TagSelector", () => {
  const defaultProps = {
    availableTags: mockTags,
    selectedTagIds: [],
    onChange: vi.fn(),
  };

  describe("Rendering", () => {
    it("should render label and placeholder", () => {
      renderWithProviders(<TagSelector {...defaultProps} />);
      expect(screen.getByText("Tagi")).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: /Wybierz tagi/i })).toBeInTheDocument();
      expect(screen.getByText("Wybierz tagi...")).toBeInTheDocument();
    });

    it("should show loading placeholder when isLoading", () => {
      renderWithProviders(<TagSelector {...defaultProps} isLoading />);
      expect(screen.getByText("Ładowanie tagów...")).toBeInTheDocument();
    });

    it("should display selected tags as badges", () => {
      renderWithProviders(<TagSelector {...defaultProps} selectedTagIds={["1", "2"]} />);
      expect(screen.getByText("JavaScript")).toBeInTheDocument();
      expect(screen.getByText("React")).toBeInTheDocument();
    });

    it("should filter out inactive tags from dropdown", async () => {
      renderWithProviders(<TagSelector {...defaultProps} />);
      await userEvent.click(screen.getByRole("combobox"));
      expect(screen.getByRole("option", { name: /JavaScript/i })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: /React/i })).toBeInTheDocument();
      expect(screen.queryByRole("option", { name: /Inactive/i })).not.toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onChange when tag is selected", async () => {
      const onChange = vi.fn();
      renderWithProviders(<TagSelector {...defaultProps} onChange={onChange} />);
      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: /JavaScript/i }));
      expect(onChange).toHaveBeenCalledWith(["1"]);
    });

    it("should call onChange when tag is removed via badge X", async () => {
      const onChange = vi.fn();
      renderWithProviders(<TagSelector {...defaultProps} selectedTagIds={["1"]} onChange={onChange} />);
      await userEvent.click(screen.getByRole("button", { name: /Usuń tag JavaScript/i }));
      expect(onChange).toHaveBeenCalledWith([]);
    });

    it("should call onChange when clear all is clicked", async () => {
      const onChange = vi.fn();
      renderWithProviders(<TagSelector {...defaultProps} selectedTagIds={["1", "2"]} onChange={onChange} />);
      await userEvent.click(screen.getByRole("button", { name: /Wyczyść wszystkie tagi/i }));
      expect(onChange).toHaveBeenCalledWith([]);
    });

    it("should toggle tag off when already selected", async () => {
      const onChange = vi.fn();
      renderWithProviders(<TagSelector {...defaultProps} selectedTagIds={["1"]} onChange={onChange} />);
      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: /JavaScript/i }));
      expect(onChange).toHaveBeenCalledWith([]);
    });
  });

  describe("Disabled state", () => {
    it("should disable combobox when isLoading", () => {
      renderWithProviders(<TagSelector {...defaultProps} isLoading />);
      const combobox = screen.getByRole("combobox");
      expect(combobox).toHaveAttribute("aria-disabled", "true");
      expect(combobox).toHaveAttribute("tabindex", "-1");
    });
  });
});
