import { describe, expect, it } from "vitest";
import { answerFromProfile, retrieve } from "@/lib/retrieve";

describe("profile retrieval", () => {
  it("finds education passages for study questions", () => {
    expect(retrieve("Where did you study?").some((p) => p.id.startsWith("edu"))).toBe(true);
  });
  it("finds the roles passage for remote work", () => {
    expect(retrieve("Are you open to remote roles?")[0]?.id).toBe("looking");
  });
});

describe("answers from the profile", () => {
  it("answers the suggestion questions from matching passages", () => {
    const study = answerFromProfile("Where did you study?").text;
    expect(study).toContain("Yeshiva University");
    expect(study).toContain("National University of Science and Technology");
    expect(study).not.toContain("80 people");
    expect(answerFromProfile("Are you open to remote roles?").text).toContain("remote");
    const neo = answerFromProfile("What have you built with Neo4j?").text;
    expect(neo).toContain("supply chain");
    expect(neo).toContain("GraphRAG");
    expect(neo).toContain("movie recommender");
    const rag = answerFromProfile("What's your experience with RAG?").text;
    expect(rag).toContain("GraphRAG");
    expect(rag).not.toContain("fail-to-pass");
  });
  it("includes the newer projects in a broad project question", () => {
    const all = answerFromProfile("What projects have you worked on?").text;
    expect(all).toContain("SmartPark");
    expect(all).toContain("weekly work hours");
    expect(all).toContain("disaster impact");
    expect(all).not.toContain("11.47");
    const park = answerFromProfile("What is SmartPark?").text;
    expect(park).toContain("85%");
    expect(park).not.toContain("movie recommender");
    const disaster = answerFromProfile("Tell me about the disaster project").text;
    expect(disaster).toContain("55.9%");
    expect(disaster).not.toContain("SmartPark");
  });
  it("refuses questions the profile does not cover", () => {
    expect(answerFromProfile("What is your salary?").text).toContain("don't have that detail");
    expect(answerFromProfile("What is your favorite food?").sources).toEqual([]);
  });
});
