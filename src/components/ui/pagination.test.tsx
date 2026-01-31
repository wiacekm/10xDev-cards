import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
} from "./pagination";

describe("Pagination", () => {
  describe("Rendering", () => {
    it("renders pagination nav with aria-label", () => {
      renderWithProviders(
        <Pagination data-testid="pagination">
          <PaginationContent />
        </Pagination>
      );
      const nav = screen.getByTestId("pagination");
      expect(nav).toBeInTheDocument();
      expect(nav).toHaveAttribute("role", "navigation");
      expect(nav).toHaveAttribute("aria-label", "pagination");
      expect(nav).toHaveAttribute("data-slot", "pagination");
    });

    it("renders pagination content and items", () => {
      renderWithProviders(
        <Pagination>
          <PaginationContent data-testid="content">
            <PaginationItem>
              <PaginationLink href="#" isActive>
                1
              </PaginationLink>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      );
      expect(screen.getByTestId("content")).toHaveAttribute("data-slot", "pagination-content");
      const link = screen.getByRole("link", { name: "1" });
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute("aria-current", "page");
      expect(link).toHaveAttribute("data-active", "true");
    });

    it("renders previous and next links", () => {
      renderWithProviders(
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      );
      expect(screen.getByRole("link", { name: /go to previous page/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /go to next page/i })).toBeInTheDocument();
    });

    it("renders ellipsis with data-slot", () => {
      const { container } = renderWithProviders(
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationEllipsis data-testid="ellipsis" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      );
      const ellipsis = screen.getByTestId("ellipsis");
      expect(ellipsis).toHaveAttribute("data-slot", "pagination-ellipsis");
      expect(ellipsis).toHaveAttribute("aria-hidden", "true");
    });
  });

  describe("PaginationLink", () => {
    it("renders inactive link without aria-current", () => {
      renderWithProviders(
        <PaginationLink href="#page2" isActive={false}>
          2
        </PaginationLink>
      );
      const link = screen.getByRole("link", { name: "2" });
      expect(link).not.toHaveAttribute("aria-current");
      expect(link).toHaveAttribute("data-active", "false");
    });
  });
});
