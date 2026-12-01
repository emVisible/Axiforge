import { useEffect, useState } from "react";
import type { WorldMapV2 } from "@axiforge/core";

import { getImageUrl } from "@/shared/lib/imageUrl";
import { uploadFileAsAsset } from "@/shared/storage/assetUpload";
import { ImageUpload, Input, Modal, ModalActions } from "@/shared/components/ui";

export default function WorldMapSettingsDialog({
  open,
  map,
  onClose,
  onApply,
}: {
  open: boolean;
  map: WorldMapV2;
  onClose: () => void;
  onApply: (patch: { title: string; image: string | null; source: WorldMapV2["source"] }) => void;
}) {
  const [title, setTitle] = useState(map.title);
  const [image, setImage] = useState<string | null>(map.image);

  useEffect(() => {
    if (!open) return;
    setTitle(map.title);
    setImage(map.image);
  }, [open, map.title, map.image]);

  const apply = () => {
    onApply({
      title: title.trim() || map.title,
      image,
      source: image ? "upload" : "blank",
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="地图设置"
      description="导入一张已有地图，作为这张图的底图；地点坐标会按图片比例对齐。"
      size="lg"
      footer={
        <ModalActions
          onCancel={onClose}
          onConfirm={apply}
          confirmLabel="应用设置"
        />
      }
    >
      <div className="space-y-4">
        <Input label="地图名称" value={title} onChange={(event) => setTitle(event.target.value)} />
        <div>
          <p className="mb-1.5 text-xs font-medium text-ink-muted">底图</p>
          <ImageUpload
            value={image ?? ""}
            onChange={(ref) => setImage(ref || null)}
            upload={uploadFileAsAsset}
            resolve={(ref) => getImageUrl(ref) ?? ""}
            fill
          />
        </div>
        <p className="text-2xs leading-relaxed text-ink-faint">
          图片会保存到本地素材库；支持 PNG/JPG。世界包目前只导出世界 JSON，图片资产随包打包后置。
        </p>
      </div>
    </Modal>
  );
}