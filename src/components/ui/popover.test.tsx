import { describe, it, expect } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
} from "./popover";

describe("Popover", () => {
  describe("Rendering", () => {
    it("renders trigger", () => {
      renderWithProviders(
        <Popover>
          <PopoverTrigger>Open popover</PopoverTrigger>
          <PopoverContent>Content</PopoverContent>
        </Popover>
      );
      expect(screen.getByRole("button", { name: /open popover/i })).toBeInTheDocument();
    });

    it("opens and shows content on trigger click", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent data-testid="popover-content">Popover content</PopoverContent>
        </Popover>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByTestId("popover-content")).toBeInTheDocument();
      expect(screen.getByText("Popover content")).toBeInTheDocument();
    });

    it("renders header, title and description", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>
            <PopoverHeader>
              <PopoverTitle>Title</PopoverTitle>
              <PopoverDescription>Description text</PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByText("Title")).toBeInTheDocument();
      expect(screen.getByText("Description text")).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("content has data-slot", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent data-testid="content">Content</PopoverContent>
        </Popover>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByTestId("content")).toHaveAttribute("data-slot", "popover-content");
    });
  });
});
