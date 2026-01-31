import { describe, it, expect } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./dialog";

describe("Dialog", () => {
  describe("Rendering", () => {
    it("renders trigger and opens dialog on click", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Title</DialogTitle>
              <DialogDescription>Description</DialogDescription>
            </DialogHeader>
            <DialogFooter>Footer</DialogFooter>
          </DialogContent>
        </Dialog>
      );
      expect(screen.getByRole("button", { name: /open/i })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText("Title")).toBeInTheDocument();
      expect(screen.getByText("Description")).toBeInTheDocument();
      expect(screen.getByText("Footer")).toBeInTheDocument();
    });

    it("renders close button when showCloseButton is true", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent showCloseButton aria-describedby={undefined}>
            <DialogTitle>Title</DialogTitle>
          </DialogContent>
        </Dialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("button", { name: /close/i })).toBeInTheDocument();
    });
  });

  describe("Interactions", () => {
    it("closes when close button is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent showCloseButton aria-describedby={undefined}>
            <DialogTitle>Title</DialogTitle>
          </DialogContent>
        </Dialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /close/i }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("has dialog role when open", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Title</DialogTitle>
          </DialogContent>
        </Dialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("dialog", { name: /title/i })).toBeInTheDocument();
    });
  });
});
