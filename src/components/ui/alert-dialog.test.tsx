import { describe, it, expect, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "@/test/test-utils";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "./alert-dialog";

describe("AlertDialog", () => {
  describe("Rendering", () => {
    it("should render trigger and open dialog on click", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <AlertDialog>
          <AlertDialogTrigger>Open</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Title</AlertDialogTitle>
              <AlertDialogDescription>Description</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction>Confirm</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
      const trigger = screen.getByRole("button", { name: /open/i });
      expect(trigger).toBeInTheDocument();
      await user.click(trigger);
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
      expect(screen.getByText("Title")).toBeInTheDocument();
      expect(screen.getByText("Description")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /confirm/i })).toBeInTheDocument();
    });

    it("should render with size prop on content", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <AlertDialog>
          <AlertDialogTrigger>Open</AlertDialogTrigger>
          <AlertDialogContent size="sm" data-testid="alert-content">
            <AlertDialogHeader>
              <AlertDialogTitle>Title</AlertDialogTitle>
              <AlertDialogDescription className="sr-only">Alert dialog</AlertDialogDescription>
            </AlertDialogHeader>
          </AlertDialogContent>
        </AlertDialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      const content = screen.getByTestId("alert-content");
      expect(content).toHaveAttribute("data-size", "sm");
    });
  });

  describe("Interactions", () => {
    it("should call onConfirm when action is clicked", async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn();
      renderWithProviders(
        <AlertDialog>
          <AlertDialogTrigger>Open</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm</AlertDialogTitle>
              <AlertDialogDescription className="sr-only">Confirmation dialog</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onConfirm}>Confirm</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      await user.click(screen.getByRole("button", { name: /confirm/i }));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it("should close when cancel is clicked", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <AlertDialog>
          <AlertDialogTrigger>Open</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Title</AlertDialogTitle>
              <AlertDialogDescription className="sr-only">Alert dialog</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction>Confirm</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("alertdialog")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /cancel/i }));
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("should have alertdialog role when open", async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <AlertDialog>
          <AlertDialogTrigger>Open</AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Title</AlertDialogTitle>
              <AlertDialogDescription className="sr-only">Alert dialog</AlertDialogDescription>
            </AlertDialogHeader>
          </AlertDialogContent>
        </AlertDialog>
      );
      await user.click(screen.getByRole("button", { name: /open/i }));
      expect(screen.getByRole("alertdialog", { name: /title/i })).toBeInTheDocument();
    });
  });
});
