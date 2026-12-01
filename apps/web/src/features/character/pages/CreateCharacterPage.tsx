import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useEditorStore, emptyCharacterData } from "@/shared/stores";
import { useCreateCharacter } from "@/shared/hooks/useCharacters";
import { CharacterEditor } from "@/features/character";
import {
  BackLink,
  Button,
  Card,
  PageHeader,
} from "@/shared/components/ui";
import Shell from "@/shared/components/Shell";
import Toast from "@/shared/components/Toast";
import { draftManager, CREATE_DRAFT_ID } from "@/shared/lib/draftManager";
import DraftRestoreDialog from "@/shared/components/ui/DraftRestoreDialog";
import { routes } from "@/shared/lib/routes";
import { getCreatorId } from "@/shared/lib/creatorId";

export default function CreateCharacterPage() {
  const navigate = useNavigate();
  const { draft, setDraft, reset } = useEditorStore();
  const createCharacter = useCreateCharacter();

  const [isPublic, setIsPublic] = useState(false);
  const [imagePath, setImagePath] = useState("");
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [showDraftDialog, setShowDraftDialog] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = draftManager.load(CREATE_DRAFT_ID);
    if (saved && !draft) {
      setShowDraftDialog(true);
    } else if (!draft) {
      setDraft(emptyCharacterData);
    }
    setReady(true);
  }, []);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  };

  const handleRestoreDraft = (draftId: string) => {
    const saved = draftManager.load(draftId);
    if (saved) setDraft(saved);
    setShowDraftDialog(false);
  };

  const handleDiscardDraft = () => {
    draftManager.remove(CREATE_DRAFT_ID);
    setShowDraftDialog(false);
    setDraft(emptyCharacterData);
  };

  if (showDraftDialog) {
    return (
      <DraftRestoreDialog
        isOpen={true}
        onRestore={handleRestoreDraft}
        onDiscard={handleDiscardDraft}
      />
    );
  }

  if (!draft || !ready) return null;

  const handleSave = async () => {
    if (!draft?.anchor?.essence?.trim()) {
      showToast("请至少填写锚点中的「概括」", "error");
      return;
    }
    if (!draft?.anchor?.name?.trim()) {
      showToast("请填写角色名称", "error");
      return;
    }

    try {
      await createCharacter.mutateAsync({
        character_data: draft,
        is_public: isPublic,
        image_path: imagePath || undefined,
        author_id: getCreatorId(),
      });
      draftManager.remove(CREATE_DRAFT_ID);
      reset();
      navigate(routes.characters.mine, { replace: true });
    } catch (err) {
      showToast("保存失败", "error");
      console.error(err);
    }
  };

  return (
    <Shell narrow>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <BackLink to={routes.characters.mine}>我的角色</BackLink>

      <PageHeader
        title="创建角色"
        description="由表及里，逐层刻画一个立体的角色"
      />

      <Card className="mb-6">
        <CharacterEditor
          imagePath={imagePath}
          onImageChange={setImagePath}
          isPublic={isPublic}
          onPublicChange={setIsPublic}
        />
      </Card>

      <Card className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="ghost"
          onClick={() => {
            draftManager.remove(CREATE_DRAFT_ID);
            reset();
            navigate(routes.characters.mine);
          }}
        >
          取消
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            draftManager.remove(CREATE_DRAFT_ID);
            setDraft(emptyCharacterData);
            setImagePath("");
          }}
        >
          重置
        </Button>
        <Button onClick={handleSave} loading={createCharacter.isPending}>
          保存角色
        </Button>
      </Card>
    </Shell>
  );
}
