import { describe, it, expect } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
} from "./command";

describe("Command", () => {
  describe("Rendering", () => {
    it("renders command with data-slot", () => {
      renderWithProviders(
        <Command data-testid="command">
          <CommandInput placeholder="Search" />
          <CommandList />
        </Command>
      );
      expect(screen.getByTestId("command")).toHaveAttribute("data-slot", "command");
    });

    it("renders CommandInput with placeholder", () => {
      renderWithProviders(
        <Command>
          <CommandInput placeholder="Search..." />
          <CommandList />
        </Command>
      );
      expect(screen.getByPlaceholderText("Search...")).toBeInTheDocument();
      expect(screen.getByPlaceholderText("Search...")).toHaveAttribute("data-slot", "command-input");
    });

    it("renders CommandList", () => {
      renderWithProviders(
        <Command>
          <CommandList data-testid="list">List</CommandList>
        </Command>
      );
      expect(screen.getByTestId("list")).toHaveAttribute("data-slot", "command-list");
    });

    it("renders CommandEmpty when no results", () => {
      renderWithProviders(
        <Command>
          <CommandInput />
          <CommandList>
            <CommandEmpty>No results found</CommandEmpty>
          </CommandList>
        </Command>
      );
      expect(screen.getByText("No results found")).toBeInTheDocument();
    });

    it("renders CommandGroup and CommandItem", () => {
      renderWithProviders(
        <Command>
          <CommandList>
            <CommandGroup heading="Actions">
              <CommandItem>New file</CommandItem>
              <CommandItem>Save</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      );
      expect(screen.getByText("Actions")).toBeInTheDocument();
      expect(screen.getByRole("option", { name: /new file/i })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: /save/i })).toBeInTheDocument();
    });

    it("renders CommandShortcut", () => {
      renderWithProviders(
        <Command>
          <CommandList>
            <CommandGroup>
              <CommandItem>
                Save
                <CommandShortcut>⌘S</CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      );
      expect(screen.getByText("⌘S")).toBeInTheDocument();
    });

    it("renders CommandSeparator", () => {
      const { container } = renderWithProviders(
        <Command>
          <CommandList>
            <CommandGroup>
              <CommandItem>A</CommandItem>
            </CommandGroup>
            <CommandSeparator data-testid="sep" />
            <CommandGroup>
              <CommandItem>B</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      );
      expect(screen.getByTestId("sep")).toHaveAttribute("data-slot", "command-separator");
    });
  });

  describe("Interactions", () => {
    it("filters items when typing in CommandInput", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Command>
          <CommandInput placeholder="Search" />
          <CommandList>
            <CommandEmpty>No results</CommandEmpty>
            <CommandGroup>
              <CommandItem>Apple</CommandItem>
              <CommandItem>Banana</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      );
      const input = screen.getByPlaceholderText("Search");
      await user.type(input, "App");
      expect(screen.getByRole("option", { name: /apple/i })).toBeInTheDocument();
    });
  });
});
