import { useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../api/client";
import ProductCard from "../components/ProductCard";
import { OCCASIONS, COLORS } from "../constants";
import { formatLabel } from "../utils";

const STEPS = [
  {
    key: "occasion",
    question: "Hi! I'm Bloom, your flower helper 🌸 What's the occasion?",
    options: [
      ...OCCASIONS.map((o) => ({ label: formatLabel(o), value: o })),
      { label: "Just browsing", value: "" },
    ],
  },
  {
    key: "budget",
    question: "Lovely! What's your budget?",
    options: [
      { label: "Up to ₹500", value: 500 },
      { label: "Up to ₹750", value: 750 },
      { label: "Up to ₹1,000", value: 1000 },
      { label: "Up to ₹1,500", value: 1500 },
      { label: "No limit", value: "" },
    ],
  },
  {
    key: "color",
    question: "Last one: any favourite colour?",
    options: [
      ...COLORS.map((c) => ({ label: formatLabel(c), value: c })),
      { label: "Any colour", value: "" },
    ],
  },
];

const initialChat = () => [{ from: "bot", text: STEPS[0].question }];

export default function Assistant() {
  const [chat, setChat] = useState(initialChat);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, result, loading]);

  const fetchRecommendations = async (finalAnswers) => {
    // Only send the answers the customer actually gave
    const payload = {};
    Object.entries(finalAnswers).forEach(([key, value]) => {
      if (value !== "") payload[key] = value;
    });

    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/assistant/recommend", payload);
      setResult(data);
      setChat((prev) => [...prev, { from: "bot", text: data.message }]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleChoice = (option) => {
    const step = STEPS[stepIndex];
    const updated = { ...answers, [step.key]: option.value };
    const withUserReply = [...chat, { from: "user", text: option.label }];

    setAnswers(updated);
    setStepIndex(stepIndex + 1);

    if (stepIndex < STEPS.length - 1) {
      setChat([...withUserReply, { from: "bot", text: STEPS[stepIndex + 1].question }]);
    } else {
      setChat(withUserReply);
      fetchRecommendations(updated);
    }
  };

  const restart = () => {
    setChat(initialChat());
    setStepIndex(0);
    setAnswers({});
    setResult(null);
    setError("");
  };

  const asking = stepIndex < STEPS.length;

  return (
    <div>
      <h2>🌸 Ask Bloom</h2>

      <div className="chat">
        {chat.map((m, i) => (
          <div key={i} className={`bubble ${m.from}`}>{m.text}</div>
        ))}
        {loading && <div className="bubble bot">Finding the perfect flowers...</div>}
      </div>

      {asking && (
        <div className="chips">
          {STEPS[stepIndex].options.map((o) => (
            <button key={o.label} className="chip" onClick={() => handleChoice(o)}>
              {o.label}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div>
          <p className="error">{error}</p>
          <button onClick={() => fetchRecommendations(answers)}>Try again</button>
        </div>
      )}

      {result && (
        <>
          {result.recommendations.length > 0 && (
            <div className="product-grid">
              {result.recommendations.map((r) => (
                <div key={r.product._id}>
                  <ProductCard product={r.product} />
                  <ul className="reasons">
                    {r.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {result.nearest && (
            <div className="product-grid">
              <ProductCard product={result.nearest} />
            </div>
          )}

          <button className="secondary restart" onClick={restart}>Start over</button>
        </>
      )}

      <div ref={bottomRef} />
    </div>
  );
}