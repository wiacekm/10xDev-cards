import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "./dropdown-menu";

describe("DropdownMenu", () => {
  describe("Rendering", () => {
    it("renders trigger", () => {
      renderWithProviders(
        <DropdownMenu>
          <DropdownMenuTrigger>Open menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
      expect(screen.getByRole("button", { name: /open menu/i })).toBeInTheDocument();
    });

    it("opens and shows content on trigger click", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <DropdownMenu>
          <DropdownMenuTrigger>Open</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuItem>Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("menuitem", { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole("menuitem", { name: /delete/i })).toBeInTheDocument();
    });

    it("renders label and separator", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <DropdownMenu>
          <DropdownMenuTrigger>Open</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Item</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByText("Actions")).toBeInTheDocument();
      expect(screen.getByRole("menuitem", { name: /item/i })).toBeInTheDocument();
    });
  });

  describe("Interactions", () => {
    it("calls onSelect when menu item is clicked", async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      renderWithProviders(
        <DropdownMenu>
          <DropdownMenuTrigger>Open</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={onSelect}>Select me</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      await user.click(screen.getByRole("menuitem", { name: /select me/i }));
      expect(onSelect).toHaveBeenCalled();
    });
  });
});
