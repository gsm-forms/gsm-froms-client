import { AppHeader } from "@/components/app-header";

// 홈(H1~H8)은 폼 목록 API를 연결하면서 만든다. 지금은 뼈대만.
export default function Home() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-10 py-12 xl:px-0">
        <h1 className="text-h1">내 폼</h1>
      </main>
    </>
  );
}
