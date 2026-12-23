import { describe, it, expect } from "vitest";
import {
  formatOvers,
  calcRunRate,
  getBucket,
  scorePrediction,
} from "../src/utils/cricket.js";

describe("cricket helpers", () => {
  it("formats legal balls into cricket overs", () => {
    expect(formatOvers(0)).toBe("0.0");
    expect(formatOvers(5)).toBe("0.5");
    expect(formatOvers(6)).toBe("1.0");
    expect(formatOvers(13)).toBe("2.1");
  });

  it("calculates run rate safely", () => {
    expect(calcRunRate(0, 0)).toBe(0);
    expect(calcRunRate(12, 6)).toBe(12);
    expect(calcRunRate(15, 12)).toBe(7.5);
  });

  it("maps over runs to required prediction buckets", () => {
    expect(getBucket(0)).toBe("0-5");
    expect(getBucket(5)).toBe("0-5");
    expect(getBucket(6)).toBe("6-10");
    expect(getBucket(10)).toBe("6-10");
    expect(getBucket(11)).toBe("11+");
    expect(getBucket(24)).toBe("11+");
  });

  it("scores predictions with 10 exact, 3 adjacent, 0 otherwise", () => {
    expect(scorePrediction("0-5", "0-5")).toBe(10);
    expect(scorePrediction("6-10", "6-10")).toBe(10);
    expect(scorePrediction("11+", "11+")).toBe(10);

    expect(scorePrediction("0-5", "6-10")).toBe(3);
    expect(scorePrediction("6-10", "11+")).toBe(3);
    expect(scorePrediction("11+", "6-10")).toBe(3);

    expect(scorePrediction("0-5", "11+")).toBe(0);
    expect(scorePrediction("11+", "0-5")).toBe(0);
  });
});
