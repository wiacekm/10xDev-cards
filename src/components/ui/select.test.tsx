import { describe, it, expect } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "./select";

describe("Select", () => {
  describe("Rendering", () => {
    it("renders trigger with placeholder", () => {
      renderWithProviders(
        <Select>
          <SelectTrigger>
            <SelectValue placeholder="Select option" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a">Option A</SelectItem>
          </SelectContent>
        </Select>
      );
      expect(screen.getByRole("combobox")).toBeInTheDocument();
      expect(screen.getByRole("combobox")).toHaveAttribute("data-slot", "select-trigger");
    });

    it("opens and shows content on trigger click", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Select>
          <SelectTrigger>
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">One</SelectItem>
            <SelectItem value="2">Two</SelectItem>
          </SelectContent>
        </Select>
      );
      await user.click(screen.getByRole("combobox"));
      expect(screen.getByRole("option", { name: /one/i })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: /two/i })).toBeInTheDocument();
    });
  });

  describe("Interactions", () => {
    it("selects option and updates value", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Select>
          <SelectTrigger>
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
          </SelectContent>
        </Select>
      );
      await user.click(screen.getByRole("combobox"));
      await user.click(screen.getByRole("option", { name: /apple/i }));
      expect(screen.getByRole("combobox")).toHaveTextContent("Apple");
    });
  });
});
