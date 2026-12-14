
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  return (
    <main style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#f1f5f9",
      padding: 20
    }}>
      <form onSubmit={handleLogin} style={{
        background: "white",
        padding: 32,
        borderRadius: 16,
        width: "100%",
        maxWidth: 400
      }}>
        <h1>KENDALI PROYEK</h1>
        <h2>KALI KEDURUS</h2>
        <p>Silakan masuk ke akun Anda.</p>

        <label>Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={{width:"100%",padding:12,margin:"8px 0 16px"}}
        />

        <label>Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={e => setPassword(e.target.value)}
          style={{width:"100%",padding:12,margin:"8px 0 16px"}}
        />

        {error && <p style={{color:"red"}}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{
            width:"100%",
            padding:14,
            background:"#0f766e",
            color:"white",
            border:0,
            borderRadius:8
          }}
        >
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>
    </main>
  );
}
