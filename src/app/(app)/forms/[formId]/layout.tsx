import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/** /forms/abc 처럼 폼 번호가 아닌 주소는 서버에 묻지 않고 없는 화면으로 안내한다 */
export default async function FormLayout({ children, params }: { children: ReactNode; params: Promise<{ formId: string }> }) {
  const { formId } = await params;
  if (!/^[1-9]\d*$/.test(formId)) notFound();
  return children;
}
