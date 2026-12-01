import { useEffect, useState } from "react";

import { Modal, ModalActions, Select } from "@/shared/components/ui";
import type { ProjectResponse } from "@/shared/types/project";

export default function ImportProjectWorldDialog({
  open,
  onClose,
  projects,
  onImport,
  pending,
  error,
}: {
  open: boolean;
  onClose: () => void;
  projects: readonly ProjectResponse[];
  onImport: (projectId: string) => void;
  pending: boolean;
  error: string | null;
}) {
  const [projectId, setProjectId] = useState("");

  useEffect(() => {
    if (open) setProjectId(projects[0]?.id ?? "");
  }, [open, projects]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="从剧本迁移世界"
      description="把项目里的旧世界志迁成顶层世界，并把该项目绑定到它。原项目数据不改。"
      footer={
        <ModalActions
          onCancel={onClose}
          onConfirm={() => projectId && onImport(projectId)}
          confirmLabel={pending ? "迁移中..." : "迁移并绑定"}
          loading={pending}
          disabled={!projectId}
        />
      }
    >
      <Select
        label="选择剧本"
        value={projectId}
        onChange={(e) => setProjectId(e.target.value)}
      >
        {projects.map((project) => (
          <option key={project.id} value={project.id}>{project.title}</option>
        ))}
      </Select>
      {projects.length === 0 && (
        <p className="mt-3 text-xs text-ink-muted">还没有剧本可迁移。</p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}