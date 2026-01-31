/**
 * TagsSelector – Unit tests
 *
 * Tests placeholder, selected tags display, toggle/remove, error message, and accessibility.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { TagsSelector } from "./TagsSelector";
import type { TagDTO } from "./types";

const createTag = (id: string, name: string): TagDTO => ({ id, name });

describe("TagsSelector", () => {
  const availableTags: TagDTO[] = [
    createTag("t1", "JavaScript"),
    createTag("t2", "React"),
    createTag("t3", "TypeScript"),
  ];

  describe("Rendering", () => {
    it("should render combobox with placeholder when no selection", () => {
      renderWithProviders(
        <TagsSelector
          availableTags={availableTags}
          selectedTagIds={[]}
          onChange={vi.fn()}
        />
      );
      expect(screen.getByRole("combobox", { name: /Wybierz tagi/i })).toBeInTheDocument();
      expect(screen.getByText("Wybierz tagi...")).toBeInTheDocument();
    });

    it("should show selected tags as badges", () => {
      renderWithProviders(
        <TagsSelector
          availableTags={availableTags}
          selectedTagIds={["t1", "t2"]}
          onChange={vi.fn()}
        />
      );
      expect(screen.getByText("JavaScript")).toBeInTheDocument();
      expect(screen.getByText("React")).toBeInTheDocument();
    });

    it("should show error message when error prop is set", () => {
      renderWithProviders(
        <TagsSelector
          availableTags={availableTags}
          selectedTagIds={[]}
          onChange={vi.fn()}
          error="Wybierz co najmniej jeden tag"
        />
      );
      expect(screen.getByRole("alert")).toHaveTextContent("Wybierz co najmniej jeden tag");
    });
  });

  describe("User interactions", () => {
    it("should call onChange without tag when remove button on badge is clicked", async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <TagsSelector
          availableTags={availableTags}
          selectedTagIds={["t1", "t2"]}
          onChange={onChange}
        />
      );
      const removeButton = screen.getByRole("button", { name: /Usuń tag JavaScript/i });
      await userEvent.click(removeButton);
      expect(onChange).toHaveBeenCalledWith(["t2"]);
    });
  });
});
