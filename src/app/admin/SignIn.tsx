"use client";
import { useActionState } from "react";
import { enter } from "./actions";
export function SignIn() {
  const [bad, go, busy] = useActionState(enter, "");
  return <form action={go} className="card max-w-md"><div className="card-b !grid-cols-1 !pt-6"><label className="f"><span>Password</span><input name="password" type="password" required autoComplete="current-password" autoFocus /></label>{bad ? <p role="alert" className="bad">{bad}</p> : null}<button type="submit" className="go-on justify-self-start" disabled={busy}>Sign in</button></div></form>;
}
