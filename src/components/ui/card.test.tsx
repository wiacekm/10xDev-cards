import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardAction,
} from "./card";

describe("Card", () => {
  describe("Rendering", () => {
    it("should render card with all subcomponents", () => {
      renderWithProviders(
        <Card data-testid="card">
          <CardHeader>
            <CardTitle>Card Title</CardTitle>
            <CardDescription>Card description text</CardDescription>
            <CardAction>Action</CardAction>
          </CardHeader>
          <CardContent>Card content</CardContent>
          <CardFooter>Footer</CardFooter>
        </Card>
      );
      expect(screen.getByTestId("card")).toHaveAttribute("data-slot", "card");
      expect(screen.getByText("Card Title")).toBeInTheDocument();
      expect(screen.getByText("Card description text")).toBeInTheDocument();
      expect(screen.getByText("Card content")).toBeInTheDocument();
      expect(screen.getByText("Footer")).toBeInTheDocument();
      expect(screen.getByText("Action")).toBeInTheDocument();
    });

    it("should render card header with data-slot", () => {
      renderWithProviders(
        <Card>
          <CardHeader data-testid="header">Header</CardHeader>
        </Card>
      );
      expect(screen.getByTestId("header")).toHaveAttribute("data-slot", "card-header");
    });

    it("should render card title with data-slot", () => {
      renderWithProviders(
        <Card>
          <CardTitle data-testid="title">Title</CardTitle>
        </Card>
      );
      expect(screen.getByTestId("title")).toHaveAttribute("data-slot", "card-title");
    });

    it("should render card description with data-slot", () => {
      renderWithProviders(
        <Card>
          <CardDescription data-testid="desc">Description</CardDescription>
        </Card>
      );
      expect(screen.getByTestId("desc")).toHaveAttribute("data-slot", "card-description");
    });

    it("should render card content with data-slot", () => {
      renderWithProviders(
        <Card>
          <CardContent data-testid="content">Content</CardContent>
        </Card>
      );
      expect(screen.getByTestId("content")).toHaveAttribute("data-slot", "card-content");
    });

    it("should render card footer with data-slot", () => {
      renderWithProviders(
        <Card>
          <CardFooter data-testid="footer">Footer</CardFooter>
        </Card>
      );
      expect(screen.getByTestId("footer")).toHaveAttribute("data-slot", "card-footer");
    });

    it("should merge custom className on Card", () => {
      renderWithProviders(
        <Card className="custom-card" data-testid="card">
          <CardContent>Content</CardContent>
        </Card>
      );
      expect(screen.getByTestId("card")).toHaveClass("custom-card");
    });
  });
});
