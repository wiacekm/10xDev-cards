/**
 * TagSelector – Unit tests
 *
 * Tests empty state, selected tags display, add/remove tags, clear all, disabled state.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { TagSelector } from "./TagSelector";

const availableTags = [
  { id: "t1", name: "JavaScript" },
  { id: "t2", name: "React" },
  { id: "t3", name: "TypeScript" },
];

describe("TagSelector", () => {
  const defaultProps = {
    selectedTags: [],
    availableTags,
    onTagsChange: vi.fn(),
  };

  describe("Rendering", () => {
    it("should render combobox with Select tags placeholder when empty", () => {
      renderWithProviders(<TagSelector {...defaultProps} />);
      expect(screen.getByRole("combobox", { name: /Select tags/i })).toBeInTheDocument();
      expect(screen.getByText("Select tags...")).toBeInTheDocument();
    });

    it("should display selected tags as badges", () => {
      renderWithProviders(<TagSelector {...defaultProps} selectedTags={[{ id: "t1", name: "JavaScript" }]} />);
      expect(screen.getByText("JavaScript")).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onTagsChange when tag is selected from dropdown", async () => {
      const onTagsChange = vi.fn();
      renderWithProviders(<TagSelector {...defaultProps} onTagsChange={onTagsChange} />);

      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: "JavaScript" }));

      expect(onTagsChange).toHaveBeenCalledWith([{ id: "t1", name: "JavaScript" }]);
    });

    it("should call onTagsChange when tag is removed via X button", async () => {
      const onTagsChange = vi.fn();
      renderWithProviders(
        <TagSelector {...defaultProps} selectedTags={[{ id: "t1", name: "JavaScript" }]} onTagsChange={onTagsChange} />
      );

      await userEvent.click(screen.getByRole("button", { name: /Remove JavaScript/i }));

      expect(onTagsChange).toHaveBeenCalledWith([]);
    });

    it("should call onTagsChange with empty array when Clear all is clicked", async () => {
      const onTagsChange = vi.fn();
      renderWithProviders(
        <TagSelector
          {...defaultProps}
          selectedTags={[
            { id: "t1", name: "JavaScript" },
            { id: "t2", name: "React" },
          ]}
          onTagsChange={onTagsChange}
        />
      );

      await userEvent.click(screen.getByRole("button", { name: /Clear all tags/i }));

      expect(onTagsChange).toHaveBeenCalledWith([]);
    });

    it("should not show Clear all when no tags selected", () => {
      renderWithProviders(<TagSelector {...defaultProps} />);
      expect(screen.queryByRole("button", { name: /Clear all tags/i })).not.toBeInTheDocument();
    });
  });

  describe("Disabled state", () => {
    it("should disable combobox when disabled prop is true", () => {
      renderWithProviders(<TagSelector {...defaultProps} disabled={true} />);
      const combobox = screen.getByRole("combobox");
      expect(combobox).toHaveAttribute("aria-disabled", "true");
      expect(combobox).toHaveAttribute("tabindex", "-1");
    });
  });
});
