"use client";

import { useFormState, useFormStatus } from "react-dom";
import { adminSignIn } from "./actions";
import styles from "./admin-shell.module.css";

function LoginButton() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending}>{pending ? "正在验证…" : "登录"}</button>;
}

export default function LoginForm() {
  const [state, action] = useFormState(adminSignIn, { ok: false, message: "" });
  return (
    <form action={action} className={styles.form}>
      <label>管理员邮箱<input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label>密码<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      {state.message && <p role="alert">{state.message}</p>}
      <LoginButton />
    </form>
  );
}
