/**
 * TagsFilter – Unit tests
 *
 * Tests combobox rendering, tag selection, badges display, and remove tag.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { TagsFilter } from "./TagsFilter";

const mockTags = [
  { id: "tag-1", name: "JavaScript" },
  { id: "tag-2", name: "React" },
  { id: "tag-3", name: "TypeScript" },
];

describe("TagsFilter", () => {
  describe("Rendering", () => {
    it("should render combobox with placeholder when no tags selected", () => {
      renderWithProviders(
        <TagsFilter availableTags={mockTags} selectedTagIds={[]} onChange={vi.fn()} />
      );
      expect(screen.getByRole("combobox", { name: "Wybierz tagi" })).toBeInTheDocument();
      expect(screen.getByText("Wybierz tagi...")).toBeInTheDocument();
    });

    it("should display count when tags are selected", () => {
      renderWithProviders(
        <TagsFilter availableTags={mockTags} selectedTagIds={["tag-1", "tag-2"]} onChange={vi.fn()} />
      );
      expect(screen.getByText("Tagi (2)")).toBeInTheDocument();
    });

    it("should show selected tags as badges", () => {
      renderWithProviders(
        <TagsFilter availableTags={mockTags} selectedTagIds={["tag-1"]} onChange={vi.fn()} />
      );
      const badge = screen.getByText("JavaScript");
      expect(badge).toBeInTheDocument();
    });
  });

  describe("User interactions", () => {
    it("should call onChange with added tag when user selects a tag", async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <TagsFilter availableTags={mockTags} selectedTagIds={[]} onChange={onChange} />
      );
      await userEvent.click(screen.getByRole("combobox"));
      await userEvent.click(screen.getByRole("option", { name: "JavaScript" }));
      expect(onChange).toHaveBeenCalledWith(["tag-1"]);
    });

    it("should call onChange without tag when user clicks badge to remove", async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <TagsFilter availableTags={mockTags} selectedTagIds={["tag-1"]} onChange={onChange} />
      );
      const badge = screen.getByText("JavaScript");
      await userEvent.click(badge);
      expect(onChange).toHaveBeenCalledWith([]);
    });

    it("should filter tags by search input", async () => {
      renderWithProviders(
        <TagsFilter availableTags={mockTags} selectedTagIds={[]} onChange={vi.fn()} />
      );
      await userEvent.click(screen.getByRole("combobox"));
      const searchInput = screen.getByPlaceholderText("Szukaj tagów...");
      await userEvent.type(searchInput, "react");
      expect(screen.getByRole("option", { name: "React" })).toBeInTheDocument();
      expect(screen.queryByRole("option", { name: "JavaScript" })).not.toBeInTheDocument();
    });
  });
});
