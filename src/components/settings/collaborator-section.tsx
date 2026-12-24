"use client";

import { useState } from "react";
import { useConfirm } from "@/components/confirm-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import {
  COLLABORATOR_ROLE_LABEL,
  useCollaborators,
  useInvite,
  useRevoke,
  useStudentSearch,
  type CollaboratorRole,
  type Student,
} from "@/lib/collaborators";
import { SettingsSection } from "./fields";

const ROLE_OPTIONS = (Object.keys(COLLABORATOR_ROLE_LABEL) as CollaboratorRole[]).map((value) => ({ value, label: COLLABORATOR_ROLE_LABEL[value] }));

/** 피그마 S1 GSM/Collaborator invite: 학생 검색 + 역할 + 초대, 아래에 초대한 학생 목록 */
export function CollaboratorSection({ id, formId }: { id?: string; formId: number }) {
  const confirm = useConfirm();
  const list = useCollaborators(formId);
  const invite = useInvite(formId);
  const revoke = useRevoke(formId);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Student | null>(null);
  const [role, setRole] = useState<CollaboratorRole>("EDITOR");
  const search = useStudentSearch(picked ? "" : query);
  const label = (s: Student) => `${s.name} (${s.studentNumber})`;

  const submit = async () => {
    if (!picked) return;
    try {
      await invite.mutateAsync({ userId: picked.id, role });
      toast(`${picked.name} 학생을 초대했어요`);
      setPicked(null);
      setQuery("");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "초대하지 못했어요");
    }
  };

  const takeBack = async (c: { id: number; name: string }) => {
    const ok = await confirm({
      title: "권한을 회수할까요?",
      description: `${c.name} 학생은 더 이상 이 폼을 볼 수 없어요.`,
      confirmLabel: "회수하기",
      danger: true,
    });
    if (!ok) return;
    try {
      await revoke.mutateAsync(c.id);
      toast("권한을 회수했어요");
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "권한을 회수하지 못했어요");
    }
  };

  const matches = !picked && query.trim() ? (search.data ?? []) : [];

  return (
    <SettingsSection id={id} title="공동작업자">
      <div className="flex items-end gap-2">
        <div className="relative flex min-w-0 flex-[312] flex-col gap-2">
          <label htmlFor="collab-search" className="text-label">
            학생 검색
          </label>
          <Input
            id="collab-search"
            placeholder="이름 또는 학번"
            autoComplete="off"
            value={picked ? label(picked) : query}
            onChange={(e) => {
              setPicked(null);
              setQuery(e.target.value);
            }}
          />
          {matches.length > 0 && (
            <ul role="listbox" className="absolute top-full right-0 left-0 z-10 mt-1 max-h-60 overflow-auto rounded-lg bg-surface p-1 shadow-popover">
              {matches.map((s) => (
                <li key={s.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    className="flex h-9 w-full items-center rounded-md px-3 text-left text-body-small hover:bg-disabled"
                    onClick={() => setPicked(s)}
                  >
                    {label(s)}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!picked && query.trim() && search.data?.length === 0 && (
            <p className="absolute top-full left-0 mt-1 text-body-small text-text-secondary">찾는 학생이 없어요</p>
          )}
        </div>
        <div className="flex flex-[160] flex-col gap-2">
          <span id="collab-role" className="text-label">
            역할
          </span>
          <Select aria-label="역할" value={role} onValueChange={(v) => setRole(v as CollaboratorRole)} options={ROLE_OPTIONS} />
        </div>
        <Button variant="secondary" disabled={!picked || invite.isPending} onClick={submit}>
          초대
        </Button>
      </div>

      <div className="mt-2">
        <h3 className="text-label">초대한 학생</h3>
        {list.isPending ? (
          <p className="mt-3 text-body-small text-text-secondary">불러오는 중…</p>
        ) : list.error ? (
          <p className="mt-3 text-body-small text-error">{list.error instanceof ApiError ? list.error.message : "목록을 불러오지 못했어요"}</p>
        ) : list.data.length === 0 ? (
          <p className="mt-3 text-body-small text-text-secondary">아직 초대한 학생이 없어요.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {list.data.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 truncate text-body-small">
                  {c.name} ({c.studentNumber}) · {COLLABORATOR_ROLE_LABEL[c.role]}
                </span>
                <span className="rounded-full bg-neutral-bg px-2.5 py-1 text-caption">{c.status === "ACCEPTED" ? "수락" : "대기"}</span>
                <Button variant="secondary" size="sm" disabled={revoke.isPending} onClick={() => takeBack(c)}>
                  권한 회수
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </SettingsSection>
  );
}
