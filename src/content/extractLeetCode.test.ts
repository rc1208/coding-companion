import { describe, expect, it } from "vitest";
import { extractProblemSnapshot } from "./extractLeetCode";

describe("extractProblemSnapshot", () => {
  it("extracts title, slug, examples, and constraints from LeetCode-like markup", () => {
    document.body.innerHTML = `
      <div data-cy="question-title">1. Two Sum</div>
      <div data-track-load="description_content">
        Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

        Example 1:
        Input: nums = [2,7,11,15], target = 9
        Output: [0,1]
        Explanation: Because nums[0] + nums[1] == 9, we return [0, 1].

        Example 2:
        Input: nums = [3,2,4], target = 6
        Output: [1,2]

        Constraints:
        2 <= nums.length <= 10^4
      </div>
    `;

    const snapshot = extractProblemSnapshot(document, "https://leetcode.com/problems/two-sum/");

    expect(snapshot.title).toBe("Two Sum");
    expect(snapshot.slug).toBe("two-sum");
    expect(snapshot.examples).toHaveLength(2);
    expect(snapshot.examples[0]).toMatchObject({
      label: "Example 1",
      input: "nums = [2,7,11,15], target = 9",
      expectedOutput: "[0,1]"
    });
    expect(snapshot.constraints).toContain("nums.length");
  });

  it("falls back to a manual example when structured examples are absent", () => {
    document.body.innerHTML = `
      <main>
        <h1>Odd Problem</h1>
        <p>This problem has no formatted examples in the current view.</p>
      </main>
    `;

    const snapshot = extractProblemSnapshot(document, "https://leetcode.com/problems/odd-problem/");

    expect(snapshot.examples).toEqual([
      {
        id: "manual-example",
        label: "Visible example",
        input: "",
        expectedOutput: "",
        explanation: "No structured example was detected on the page."
      }
    ]);
  });
});
