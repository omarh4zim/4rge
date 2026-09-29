"use client";

import { useRef } from "react";
import { useWorkspaceStore } from "@/store/workspace";
import { WorkspaceLayout } from "@/components/layout/WorkspaceLayout";

export function ClientWorkspace({ initialData }: { initialData: any }) {
  const initialized = useRef(false);

  if (!initialized.current) {
    useWorkspaceStore.setState({
      questId: initialData.questId,
      code: initialData.code,
      starterCode: initialData.starterCode,
      instructions: initialData.instructions,
      track: initialData.track,
      xpBounty: initialData.xpBounty,
      title: initialData.title,
    });
    initialized.current = true;
  }

  return <WorkspaceLayout />;
}
