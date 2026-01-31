import { describe, it, expect } from "vitest";
import { renderWithProviders, screen } from "@/test/test-utils";
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from "./table";

describe("Table", () => {
  describe("Rendering", () => {
    it("renders table with container and data-slot", () => {
      const { container } = renderWithProviders(
        <Table>
          <TableBody>
            <TableRow>
              <TableCell>Cell</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      const wrapper = container.querySelector("[data-slot='table-container']");
      expect(wrapper).toBeInTheDocument();
      const table = container.querySelector("[data-slot='table']");
      expect(table).toBeInTheDocument();
    });

    it("renders header, body, footer and caption", () => {
      renderWithProviders(
        <Table>
          <TableCaption>Caption</TableCaption>
          <TableHeader data-testid="header">
            <TableRow>
              <TableHead>Name</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody data-testid="body">
            <TableRow>
              <TableCell>Alice</TableCell>
            </TableRow>
          </TableBody>
          <TableFooter data-testid="footer">
            <TableRow>
              <TableCell>Total</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      );
      expect(screen.getByTestId("header")).toHaveAttribute("data-slot", "table-header");
      expect(screen.getByTestId("body")).toHaveAttribute("data-slot", "table-body");
      expect(screen.getByTestId("footer")).toHaveAttribute("data-slot", "table-footer");
      expect(screen.getByText("Caption")).toBeInTheDocument();
      expect(screen.getByText("Name")).toBeInTheDocument();
      expect(screen.getByText("Alice")).toBeInTheDocument();
    });

    it("renders table head and cell with data-slot", () => {
      renderWithProviders(
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead data-testid="head">Col</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell data-testid="cell">Data</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      );
      expect(screen.getByTestId("head")).toHaveAttribute("data-slot", "table-head");
      expect(screen.getByTestId("cell")).toHaveAttribute("data-slot", "table-cell");
    });
  });
});
