import Link from "next/link";
import CatalogEditor from "@/components/catalog-editor";
import { getAdminState } from "@/lib/admin-server";
import { previewAdminSetupIssues } from "@/lib/admin-config";
import { adminSignOut } from "./actions";
import LoginForm from "./login-form";
import styles from "./admin-shell.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "目录管理 | CampusNav", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const state = await getAdminState();
  const setupIssues = state.mode === "setup" ? previewAdminSetupIssues() : [];
  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>CAMPUSNAV · 管理后台</p><h1>目录工作台</h1></div>
        <Link className={styles.link} href="/">返回导航首页</Link>
      </header>
      {state.mode === "live" ? (
        <>
          <div className={styles.bar}>
            <span>当前管理员：{state.email}</span>
            <form action={adminSignOut}><button type="submit">退出登录</button></form>
          </div>
          <CatalogEditor initialDraft={state.draft} initialRevision={state.revision} mode="live" publicationReady={state.publicationReady} />
        </>
      ) : (
        <section className={styles.panel}>
          {state.mode === "signed-out" ? (
            <><h2>管理员登录</h2><p>仅限已授权的 CampusNav 管理员，不开放注册。</p><LoginForm /></>
          ) : state.mode === "denied" ? (
            <><h2>无法进入后台</h2><p>当前账号未获授权，或管理服务暂不可用。请确认登录账号，或稍后再试。</p>
              <form action={adminSignOut}><button type="submit">退出当前会话</button></form></>
          ) : (
            <><h2>管理后台尚未接通</h2><p>管理员登录尚未配置好，公开目录可以照常访问。</p>
              {setupIssues.length > 0 && <p>预览部署缺少配置或格式不正确：<code>{setupIssues.join("、")}</code></p>}
              {process.env.VERCEL_ENV === "preview" && <Link className={styles.link} href="/admin/demo">打开演示后台（无需登录，不会发布）</Link>}</>
          )}
        </section>
      )}
    </main>
  );
}
