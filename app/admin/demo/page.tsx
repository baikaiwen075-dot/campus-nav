import Link from "next/link";
import { notFound } from "next/navigation";
import CatalogEditor from "@/components/catalog-editor";
import { makeInitialDraft } from "@/lib/catalog-model";
import styles from "../admin-shell.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "目录管理演示 | CampusNav", robots: { index: false, follow: false } };

export default function DemoAdminPage() {
  const isPreview = process.env.VERCEL_ENV === "preview";
  const isLocal = !process.env.VERCEL_ENV && !process.env.VERCEL && process.env.CAMPUS_ENABLE_DEMO === "1";
  if (!isPreview && !isLocal) notFound();

  return (
    <main className={styles.shell}>
      <header className={styles.header}>
        <div><p className={styles.kicker}>CAMPUSNAV · 管理后台</p><h1>目录工作台</h1></div>
        <Link className={styles.link} href="/">返回导航首页</Link>
      </header>
      <p className={styles.demo}><strong>演示模式</strong>　改动仅保存在此浏览器。「模拟发布」不会修改正式站，不需要输入账号密码。</p>
      <CatalogEditor initialDraft={makeInitialDraft()} initialRevision={0} mode="demo" publicationReady />
    </main>
  );
}
