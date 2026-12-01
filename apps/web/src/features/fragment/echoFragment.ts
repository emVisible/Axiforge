import {
  createFragmentArtifact,
  type FragmentArtifact,
  type FragmentManifest,
  type Instruction,
} from "@axiforge/core";

const say = (text: string): Instruction => ({
  op: "say",
  characterId: "yansha",
  speaker: "晏纱",
  text,
});

const narrate = (text: string): Instruction => ({ op: "narration", text });

const manifest: FragmentManifest = {
  fragmentId: "fragment:echo/letter",
  version: 1,
  title: "旧店来信",
  entry: "beat:open",
  exits: [
    {
      id: "read",
      label: "修复",
      beatId: "ticket",
      effects: {
        flags: { read_letter: true },
        memory: { letter: "read" },
        relations: { "yansha.player.trust": 1 },
      },
    },
    {
      id: "bell",
      label: "留下",
      beatId: "stay",
      effects: {
        flags: { stayed_with_bell: true },
        memory: { bell_story: "kept" },
        relations: { "yansha.player.closeness": 1, "yansha.player.trust": 1 },
      },
    },
    {
      id: "leave",
      label: "道别",
      beatId: "leave",
      effects: {
        flags: { read_letter: false },
        memory: { letter: "deferred" },
      },
    },
  ],
  inputs: {
    flags: ["met_yansha"],
    relations: ["yansha.player.closeness", "yansha.player.trust"],
    locales: ["zh-CN"],
  },
  capabilities: ["stage", "overlay", "headless", "relations"],
  assets: [
    "bg:echo/interior",
    "sprite:yansha/neutral",
    "audio-se:brass-bell",
    "audio-group:rain-night",
  ],
  presentation: { modes: ["stage", "overlay", "headless"], skin: "echo-default" },
  save: { mode: "host", snapshot: ["flags", "memory", "relations"] },
  budget: { bytes: 128 * 1024, durationSec: 180 },
};

export const echoFragment: FragmentArtifact = createFragmentArtifact(manifest, {
  irVersion: 1,
  projectId: "fragment-echo-letter",
  title: "旧店来信",
  startBeatId: "open",
  characters: [
    {
      id: "yansha",
      name: "晏纱",
      imagePath: "/media/characters/yansha/neutral.png",
      expressions: {
        neutral: "/media/characters/yansha/neutral.png",
        smile: "/media/characters/yansha/smile.png",
        sad: "/media/characters/yansha/sad.png",
      },
    },
  ],
  scenes: [
    {
      id: "echo-shop",
      title: "回声修复店",
      backgroundImage: "/media/scenes/echo-shop-interior.jpg",
    },
  ],
  items: [],
  transitions: [
    { from: "open", to: "ticket", label: "读信" },
    { from: "open", to: "bell", label: "问铃铛" },
    { from: "open", to: "leave", label: "改天再来" },
    { from: "bell", to: "ticket", label: "把票根递给她" },
    { from: "bell", to: "stay", label: "留下来帮她整理旧物" },
    { from: "bell", to: "leave", label: "说改天再来" },
  ],
  beats: [
    {
      id: "open",
      sceneId: "echo-shop",
      script: [
        narrate("雨停后的旧城区泛着潮光。"),
        say("欢迎光临。修东西，还是躲雨？"),
        narrate("她没有抬头，手里的螺丝刀停在半空。"),
        say("……是你。"),
        say("柜台上有一封信。写给你的。"),
        {
          op: "choice",
          options: [
            { label: "读信", to: "ticket" },
            { label: "问铃铛", to: "bell" },
            { label: "改天再来", to: "leave" },
          ],
        },
      ],
    },
    {
      id: "ticket",
      sceneId: "echo-shop",
      isEnding: true,
      endingLabel: "修复",
      script: [
        say("三年前的票根，你还留着。"),
        narrate("她把票根对着灯看了看，又轻轻放下。"),
        say("旧物能修好，但不一定修得回原样。"),
        say("这盘录音带受潮了。要修吗？"),
        narrate("唱针落下，三年前的雨声重新响起来。"),
        say("……这一次，我会替你收着。"),
      ],
    },
    {
      id: "bell",
      sceneId: "echo-shop",
      script: [
        narrate("柜台角落，黄铜铃和一把旧钥匙收在票夹旁。"),
        say("铃铛和钥匙不卖。"),
        say("店起火那天，我只抢出了它们。"),
        say("听见铃响，我就知道，还有人会推门进来。"),
        {
          op: "choice",
          options: [
            { label: "把票根递给她", to: "ticket" },
            { label: "留下来帮她整理旧物", to: "stay" },
            { label: "说改天再来", to: "leave" },
          ],
        },
      ],
    },
    {
      id: "stay",
      sceneId: "echo-shop",
      isEnding: true,
      endingLabel: "留下",
      script: [
        say("那就帮我把这些旧物擦一擦吧。"),
        narrate("你擦到铃铛时，它轻轻响了一声。"),
        say("听。它记得你。"),
      ],
    },
    {
      id: "leave",
      sceneId: "echo-shop",
      isEnding: true,
      endingLabel: "道别",
      script: [
        narrate("你把信收进外套。"),
        say("下次再来。铃铛会记得。"),
        narrate("门在身后合上，黄铜铃响了一声。"),
      ],
    },
  ],
});
