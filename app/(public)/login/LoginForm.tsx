"use client";
import { useState } from "react";
import { sendMagicLink, signInWithPassword } from "./actions";

export default function LoginForm({ error }: { error?: string }) {
  const [state, setState] = useState<{ ok?: boolean; msg?: string }>(error ? { msg: "That link didn't work. Send a new one." } : {});
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState("");
  const [email, setEmail] = useState("linneamoritzcv@gmail.com");
  const [show, setShow] = useState(false);
  return (
    <form
      action={async (fd) => {
        setBusy(true);
        if (pw) {
          const r = await signInWithPassword(fd);
          if (r.ok) { window.location.href = "/app"; return; }
          setState(r);
        } else {
          setState(await sendMagicLink(fd));
        }
        setBusy(false);
      }}
    >
      <label htmlFor="email" className="msg">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label htmlFor="password" className="msg">Password (leave empty to get a magic link)</label>
      <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} />
      <label className="msg" style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} style={{ width: "auto" }} /> Show password</label>
      <button type="submit" disabled={busy}>{busy ? "One moment..." : pw ? "Sign in" : "Send magic link"}</button>
      {state.msg ? <p className="msg" role="status">{state.msg}</p> : null}
    </form>
  );
}
