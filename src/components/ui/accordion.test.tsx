import { describe, it, expect } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "./accordion";

describe("Accordion", () => {
  describe("Rendering", () => {
    it("should render accordion with items", () => {
      const { container } = renderWithProviders(
        <Accordion type="single" collapsible>
          <AccordionItem value="item-1">
            <AccordionTrigger>Section 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      expect(screen.getByRole("button", { name: /section 1/i })).toBeInTheDocument();
      // Radix may not render content body when closed; assert content region exists
      const contentRegions = container.querySelectorAll("[data-slot='accordion-content']");
      expect(contentRegions.length).toBe(1);
    });

    it("should render multiple items", () => {
      const { container } = renderWithProviders(
        <Accordion type="single" collapsible>
          <AccordionItem value="item-1">
            <AccordionTrigger>Section 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>Section 2</AccordionTrigger>
            <AccordionContent>Content 2</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      expect(screen.getByRole("button", { name: /section 1/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /section 2/i })).toBeInTheDocument();
      const contentRegions = container.querySelectorAll("[data-slot='accordion-content']");
      expect(contentRegions.length).toBe(2);
    });

    it("should have data-slot attributes", () => {
      renderWithProviders(
        <Accordion type="single" collapsible data-testid="accordion-root">
          <AccordionItem value="item-1" data-testid="accordion-item">
            <AccordionTrigger>Trigger</AccordionTrigger>
            <AccordionContent>Content</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      const root = screen.getByTestId("accordion-root");
      expect(root).toHaveAttribute("data-slot", "accordion");
      const item = screen.getByTestId("accordion-item");
      expect(item).toHaveAttribute("data-slot", "accordion-item");
    });
  });

  describe("Interactions", () => {
    it("should expand content when trigger is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Accordion type="single" collapsible>
          <AccordionItem value="item-1">
            <AccordionTrigger>Section 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      const trigger = screen.getByRole("button", { name: /section 1/i });
      await user.click(trigger);
      const content = screen.getByText("Content 1");
      expect(content).toBeVisible();
    });

    it("should collapse content when trigger is clicked again", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Accordion type="single" collapsible>
          <AccordionItem value="item-1">
            <AccordionTrigger>Section 1</AccordionTrigger>
            <AccordionContent>Content 1</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      const trigger = screen.getByRole("button", { name: /section 1/i });
      await user.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      await user.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });
  });

  describe("Accessibility", () => {
    it("should have accessible trigger", () => {
      renderWithProviders(
        <Accordion type="single" collapsible>
          <AccordionItem value="item-1">
            <AccordionTrigger>Expand section</AccordionTrigger>
            <AccordionContent>Content</AccordionContent>
          </AccordionItem>
        </Accordion>
      );
      const trigger = screen.getByRole("button", { name: /expand section/i });
      expect(trigger).toBeInTheDocument();
    });
  });
});
