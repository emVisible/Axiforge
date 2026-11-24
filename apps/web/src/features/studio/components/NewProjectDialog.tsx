import { useEffect, useState } from "react";

import { Input, Modal, ModalActions } from "@/shared/components/ui";

/** 新建剧本弹窗：标题是唯一输入，失败原因原样显示，不吞掉用户刚敲的名字。 */
export default function NewProjectDialog({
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
      title="新建剧本"
      description="为你的叙事世界取一个名字"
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
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="剧本标题"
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
