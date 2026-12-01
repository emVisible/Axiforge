import { useEffect, useState } from "react";

import { Input, Modal, ModalActions } from "@/shared/components/ui";

export default function NewWorldDialog({
  open,
  onClose,
  onCreate,
  pending,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (title: string) => void;
  pending: boolean;
  error: string | null;
}) {
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (!open) setTitle("");
  }, [open]);

  const submit = () => {
    if (title.trim()) onCreate(title.trim());
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="新建世界"
      description="先有一个容器，地图和剧本可以之后慢慢长出来。"
      footer={
        <ModalActions
          onCancel={onClose}
          onConfirm={submit}
          confirmLabel={pending ? "创建中..." : "创建"}
          loading={pending}
          disabled={!title.trim()}
        />
      }
    >
      <Input
        label="世界名称"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="例如：交汇港"
        autoFocus
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}