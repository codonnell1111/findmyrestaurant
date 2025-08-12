import React from "react";
import { useToast } from "../provider/toast";

export default function ToastStack() {
  const { toasts } = useToast();
  return (
    <div
      aria-live="polite"
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        display: "grid",
        gap: 8,
        zIndex: 3000,
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast-${t.type}`}
          style={{
            padding: "10px 14px",
            borderRadius: 12,
            boxShadow: "0 8px 20px rgba(0,0,0,.15)",
            color: "#222",
            background:
              t.type === "error"
                ? "linear-gradient(145deg,#ffd1d8,#ffc4cc)"
                : t.type === "success"
                ? "linear-gradient(145deg,#d4ffe7,#edfff6)"
                : "linear-gradient(145deg,#fff7d6,#ffe7b3)",
            border: "1px solid rgba(0,0,0,.08)",
            minWidth: 180,
            fontWeight: 600,
          }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
