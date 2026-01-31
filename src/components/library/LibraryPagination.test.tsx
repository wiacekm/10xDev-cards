/**
 * LibraryPagination – Unit tests
 *
 * Tests prev/next buttons, page links, onPageChange.
 * Pagination uses <a> without href so we query by text/label.
 */

import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { LibraryPagination } from "./LibraryPagination";

describe("LibraryPagination", () => {
  it("should render navigation", () => {
    renderWithProviders(
      <LibraryPagination currentPage={1} totalPages={5} onPageChange={vi.fn()} />
    );
    expect(screen.getByRole("navigation", { name: "pagination" })).toBeInTheDocument();
  });

  it("should show current page as active", () => {
    renderWithProviders(
      <LibraryPagination currentPage={2} totalPages={5} onPageChange={vi.fn()} />
    );
    const page2Link = screen.getByText("2", { selector: "a" });
    expect(page2Link).toHaveAttribute("aria-current", "page");
  });

  it("should call onPageChange with previous page when previous is clicked", async () => {
    const onPageChange = vi.fn();
    renderWithProviders(
      <LibraryPagination currentPage={2} totalPages={5} onPageChange={onPageChange} />
    );
    const prevLink = screen.getByLabelText("Go to previous page");
    await userEvent.click(prevLink);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("should call onPageChange with next page when next is clicked", async () => {
    const onPageChange = vi.fn();
    renderWithProviders(
      <LibraryPagination currentPage={2} totalPages={5} onPageChange={onPageChange} />
    );
    const nextLink = screen.getByLabelText("Go to next page");
    await userEvent.click(nextLink);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("should call onPageChange with page number when page link is clicked", async () => {
    const onPageChange = vi.fn();
    renderWithProviders(
      <LibraryPagination currentPage={1} totalPages={5} onPageChange={onPageChange} />
    );
    const page3Link = screen.getByText("3", { selector: "a" });
    await userEvent.click(page3Link);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });
});
