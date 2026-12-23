import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { FormCard } from "@/components/form-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// 컴포넌트 확인용 페이지. 개발 서버에서만 열린다 (/dev)
export default function DevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <>
      <AppHeader />
      <main className="mx-auto w-full max-w-[1200px] flex-1 space-y-10 px-10 py-12 xl:px-0">
        <section className="space-y-4">
          <h2 className="text-h2">버튼</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">새 폼 만들기</Button>
            <Button>게시하기</Button>
            <Button size="lg">크게</Button>
            <Button variant="secondary" size="sm">66명에게 알림 보내기</Button>
            <Button variant="ghost" size="sm">고스트</Button>
            <Button variant="danger" size="sm">삭제</Button>
            <Button disabled size="sm">비활성</Button>
          </div>
        </section>
        <section className="max-w-md space-y-4">
          <h2 className="text-h2">입력·토글·탭</h2>
          <Input placeholder="답변을 입력해 주세요" />
          <Input invalid defaultValue="잘못된 값" />
          <div className="flex items-center gap-3">
            <Switch defaultChecked /> <span className="text-body-small">자동 알림 예약</span>
          </div>
          <Tabs defaultValue="mine">
            <TabsList>
              <TabsTrigger value="mine">내가 만든 폼</TabsTrigger>
              <TabsTrigger value="joined">참여한 폼</TabsTrigger>
              <TabsTrigger value="shared">공유받은 폼</TabsTrigger>
            </TabsList>
          </Tabs>
        </section>
        <section className="space-y-4">
          <h2 className="text-h2">폼 카드</h2>
          <div className="grid max-w-[840px] grid-cols-2 gap-8">
            <FormCard href="#" status="PUBLISHED" title="학교 축제 프로그램 수요조사" meta="2학년 대상 · 12월 11일 마감" responseCount={137} targetCount={203} />
            <FormCard href="#" status="SCHEDULED" title="급식 만족도 설문" meta="2학년 대상 · 12월 22일 마감" responseCount={0} targetCount={203} note="12월 15일 09:00 게시" />
            <FormCard href="#" status="DRAFT" title="동아리 발표회 시간 예약" meta="응답 대상 미정" note="2분 전 저장" />
            <FormCard href="#" status="CLOSED" title="11월 학급 회의 안건" meta="2학년 3반 대상 · 11월 28일 마감" responseCount={26} targetCount={28} />
          </div>
        </section>
      </main>
    </>
  );
}
