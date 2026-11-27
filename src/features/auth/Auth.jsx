import { useState } from "react";
import { supabase, unwrap } from "../../lib/supabase.js";

export default function Auth({ user }) {
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const credentials = {
        email: form.get("email"),
        password: form.get("password"),
      };
      if (signup) {
        unwrap(
          await supabase.auth.signUp({
            ...credentials,
            options: { data: { username: form.get("username") } },
          }),
        );
        setMessage(
          "Account created. Check your email for confirmation, then sign in.",
        );
      } else unwrap(await supabase.auth.signInWithPassword(credentials));
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }
  if (!supabase)
    return (
      <section className="panel narrow">
        <h1>Connect your library</h1>
        <p>
          Authentication requires your Supabase project. Add the two public
          configuration values from <code>.env.example</code> to{" "}
          <code>.env</code>, then restart Vite.
        </p>
      </section>
    );
  if (user)
    return (
      <section className="panel narrow">
        <h1>You’re signed in</h1>
        <p>{user.email}</p>
        <button
          onClick={async () => {
            try {
              unwrap(await supabase.auth.signOut());
            } catch (e) {
              setMessage(e.message);
            }
          }}
        >
          Sign out
        </button>
        <p role="status">{message}</p>
      </section>
    );
  return (
    <section className="panel narrow">
      <span className="eyebrow">CONTRIBUTE TO THE COLLECTION</span>
      <h1>{signup ? "Join Cubing Library" : "Welcome back"}</h1>
      <p>Help build a library that cubers can trust.</p>
      <form onSubmit={submit} className="stack">
        {signup && (
          <label>
            Username
            <input
              name="username"
              required
              pattern="[a-z0-9_]{3,30}"
              minLength={3}
              maxLength={30}
              autoComplete="username"
              placeholder="lowercase_letters"
            />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength={8}
            required
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        <button className="primary" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>
      <p role="status">{message}</p>
      <button className="text-button" onClick={() => setSignup(!signup)}>
        {signup ? "Already have an account? Sign in" : "Create an account"}
      </button>
    </section>
  );
}
