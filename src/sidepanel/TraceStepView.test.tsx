import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TraceStepView } from "./App";

describe("TraceStepView", () => {
  it("renders variables and highlighted collection entries", () => {
    render(
      <TraceStepView
        step={{
          index: 1,
          pseudocodeRef: "look at current item",
          action: "Compare current value with the target complement.",
          variables: { i: "1", complement: "2" },
          collections: [{ name: "nums", values: ["2", "7", "11"], activeIndices: [1] }],
          outputSoFar: "none yet",
          note: "This step only observes state."
        }}
      />
    );

    expect(screen.getByText("look at current item")).toBeInTheDocument();
    expect(screen.getByText("Compare current value with the target complement.")).toBeInTheDocument();
    expect(screen.getByText("nums")).toBeInTheDocument();
    expect(screen.getByText("complement")).toBeInTheDocument();
    expect(screen.getAllByText("2")).toHaveLength(2);
  });

  it("renders an empty variable state", () => {
    render(
      <TraceStepView
        step={{
          index: 1,
          pseudocodeRef: "return",
          action: "Finish",
          variables: {}
        }}
      />
    );

    expect(screen.getByText("No variables changed in this step.")).toBeInTheDocument();
  });
});
