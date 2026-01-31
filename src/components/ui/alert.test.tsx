import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import { Alert, AlertTitle, AlertDescription } from "./alert";

describe("Alert", () => {
  describe("Rendering", () => {
    it("should render with default variant", () => {
      renderWithProviders(
        <Alert>
          <AlertTitle>Title</AlertTitle>
          <AlertDescription>Description text</AlertDescription>
        </Alert>
      );
      const alert = screen.getByRole("alert");
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveAttribute("data-slot", "alert");
      expect(screen.getByText("Title")).toBeInTheDocument();
      expect(screen.getByText("Description text")).toBeInTheDocument();
    });

    it("should render with destructive variant", () => {
      renderWithProviders(
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Something went wrong</AlertDescription>
        </Alert>
      );
      const alert = screen.getByRole("alert");
      expect(alert).toBeInTheDocument();
      expect(alert).toHaveClass(/destructive/);
    });

    it("should merge custom className", () => {
      renderWithProviders(
        <Alert className="custom-alert">
          <AlertTitle>Title</AlertTitle>
        </Alert>
      );
      const alert = screen.getByRole("alert");
      expect(alert).toHaveClass("custom-alert");
    });

    it("should render title with data-slot", () => {
      renderWithProviders(
        <Alert>
          <AlertTitle data-testid="alert-title">Title</AlertTitle>
        </Alert>
      );
      const title = screen.getByTestId("alert-title");
      expect(title).toHaveAttribute("data-slot", "alert-title");
    });

    it("should render description with data-slot", () => {
      renderWithProviders(
        <Alert>
          <AlertDescription data-testid="alert-desc">Description</AlertDescription>
        </Alert>
      );
      const desc = screen.getByTestId("alert-desc");
      expect(desc).toHaveAttribute("data-slot", "alert-description");
    });
  });

  describe("Accessibility", () => {
    it("should have role alert", () => {
      renderWithProviders(<Alert>Message</Alert>);
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
  });
});
