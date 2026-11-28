"use client";
import { useState } from "react";
import { setPassword } from "./passwordAction";

export default function SetPassword() {
  const [msg, setMsg] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(true);
  return (
    <form className="card p-4 space-y-2" action={async (fd) => setMsg((await setPassword(fd)).msg)}>
      <h2 className="font-semibold">Password</h2>
      <p className="text-sm text-muted">Set a password so you can sign in from any browser without a magic link.</p>
      <div className="flex gap-2">
        <input name="password" type={show ? "text" : "password"} autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={10} className="border border-line rounded-lg px-3 py-2 flex-1" />
        <button className="btn btn-primary">Save password</button>
      </div>
      <label className="text-sm text-muted flex items-center gap-2"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
      {msg ? <p className="text-sm" role="status">{msg}</p> : null}
    </form>
  );
}
