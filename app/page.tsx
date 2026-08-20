"use client";

import { FormEvent, useState } from "react";

type Source = { id: string; title: string; excerpt: string; score: number };
type Agent = { name: string; status: string; output: string };
type Result = { answer: string; mode: string; sources: Source[]; agents: Agent[] };

const suggestions = [
  "Which products need urgent restocking?",
  "What promotions are active this week?",
  "Find promotional items with low stock.",
];

export default function Home() {
  const [question, setQuestion] = useState(suggestions[0]);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function ask(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
      });
      if (!response.ok) throw new Error("The assistant could not complete this request.");
      setResult(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Inventory AI home">
          <span className="brandMark">AI</span>
          <span>Inventory Intelligence</span>
        </a>
        <nav aria-label="Project links">
          <a href="#architecture">Architecture</a>
          <a href="https://anjuvigil.github.io/portfolio/" target="_blank" rel="noreferrer">Portfolio</a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="heroCopy">
          <p className="eyebrow">RAG + MULTI-AGENT DEMONSTRATION</p>
          <h1>Ask your inventory.<br /><span>Act on the answer.</span></h1>
          <p className="lede">
            A grounded AI assistant that retrieves facts from inventory and promotion documents,
            delegates analysis to specialist agents, and returns a cited recommendation.
          </p>
          <div className="stackPills" aria-label="Technology stack">
            <span>Gemini</span><span>Semantic retrieval</span><span>Agent orchestration</span><span>TypeScript</span>
          </div>
        </div>

        <div className="assistantCard">
          <div className="cardHeader">
            <div><span className="liveDot" /> Assistant online</div>
            <span className="dataset">8 indexed records</span>
          </div>
          <form onSubmit={ask}>
            <label htmlFor="question">Ask about inventory or promotions</label>
            <div className="inputRow">
              <input id="question" value={question} onChange={(e) => setQuestion(e.target.value)} />
              <button type="submit" disabled={loading}>{loading ? "Running…" : "Ask AI"}</button>
            </div>
          </form>
          <div className="suggestions">
            {suggestions.map((item) => <button type="button" key={item} onClick={() => setQuestion(item)}>{item}</button>)}
          </div>
          {error && <p className="error">{error}</p>}
          {!result && !loading && (
            <div className="emptyState">
              <span>01</span><p>Enter a question to watch retrieval and agent orchestration run.</p>
            </div>
          )}
          {loading && (
            <div className="loadingState">
              <i /><i /><i /><p>Retrieving evidence and coordinating agents…</p>
            </div>
          )}
          {result && !loading && (
            <div className="result" aria-live="polite">
              <div className="modeBadge">{result.mode}</div>
              <h2>Grounded answer</h2>
              <p>{result.answer}</p>
              <h3>Agent trace</h3>
              <div className="agentGrid">
                {result.agents.map((agent) => (
                  <article key={agent.name}><b>{agent.name}</b><span>{agent.status}</span><p>{agent.output}</p></article>
                ))}
              </div>
              <h3>Retrieved sources</h3>
              <div className="sourceList">
                {result.sources.map((source) => (
                  <article key={source.id}>
                    <div><b>{source.title}</b><span>{Math.round(source.score * 100)}% match</span></div>
                    <p>{source.excerpt}</p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="metrics">
        <div><strong>3</strong><span>Cooperating agents</span></div>
        <div><strong>Top 3</strong><span>Evidence chunks retrieved</span></div>
        <div><strong>100%</strong><span>Answers cite context</span></div>
        <div><strong>0</strong><span>Private company data used</span></div>
      </section>

      <section className="architecture" id="architecture">
        <div className="sectionIntro">
          <p className="eyebrow">HOW IT WORKS</p>
          <h2>One question. A visible chain of work.</h2>
          <p>The system separates retrieval, specialist reasoning, and final synthesis so every response is explainable.</p>
        </div>
        <div className="flow">
          <article><span>01</span><b>Retrieve</b><p>Rank document chunks against the user’s question and select the strongest evidence.</p></article>
          <article><span>02</span><b>Inventory Agent</b><p>Checks stock levels, thresholds, and operational urgency.</p></article>
          <article><span>03</span><b>Promotion Agent</b><p>Checks campaign dates, discounts, and promotional risk.</p></article>
          <article><span>04</span><b>Coordinator</b><p>Combines specialist findings into one cited action plan.</p></article>
        </div>
      </section>

      <section className="about">
        <p className="eyebrow">MY CONTRIBUTION</p>
        <h2>Designed and built by Anju Vigil</h2>
        <p>
          I designed the RAG flow, prepared the sample retail knowledge base, implemented retrieval and source scoring,
          created the specialist-agent prompts and orchestration logic, integrated Gemini, and built the responsive interface.
        </p>
        <a href="https://anjuvigil.github.io/portfolio/" target="_blank" rel="noreferrer">View full-stack portfolio →</a>
      </section>

      <footer><span>AI Inventory Intelligence Assistant</span><span>Portfolio project · Sample data only</span></footer>
    </main>
  );
}
