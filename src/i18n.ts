export type Lang = "zh" | "en";

export interface Strings {
  today: string;
  allDone: string;
  remaining: (n: number) => string;
  modeDesktop: string;
  modePinned: string;
  pinTooltip: (pinned: boolean) => string;
  prevDay: string;
  nextDay: string;
  carryOverPrompt: (n: number) => string;
  carryOverBtn: string;
  emptyToday: string;
  emptyOther: string;
  emptyHint: string;
  inputPlaceholder: string;
  reminderTooltip: string;
  reminderTitle: string;
  done: string;
  snooze5m: string;
  edit: string;
  del: string;
  save: string;
  cancel: string;
  quick10m: string;
  quick30m: string;
  quick1h: string;
  welcome1: string;
  welcome2: string;
  langTooltip: string;
}

const zh: Strings = {
  today: "今天",
  allDone: "全部完成",
  remaining: (n) => `${n} 项待办`,
  modeDesktop: "桌面贴合",
  modePinned: "置顶悬浮",
  pinTooltip: (pinned) =>
    pinned ? "已置顶悬浮（点击切回桌面贴合）" : "桌面贴合模式（点击置顶悬浮）",
  prevDay: "前一天",
  nextDay: "后一天",
  carryOverPrompt: (n) => `此前有 ${n} 项未完成`,
  carryOverBtn: "顺延到今天",
  emptyToday: "今天还没有安排",
  emptyOther: "这一天没有安排",
  emptyHint: "在下方输入内容即可快速记录",
  inputPlaceholder: "添加今日安排...",
  reminderTooltip: "设置提醒时间",
  reminderTitle: "GlassMemo 提醒",
  done: "完成",
  snooze5m: "+5分",
  edit: "编辑",
  del: "删除",
  save: "保存",
  cancel: "取消",
  quick10m: "+10分",
  quick30m: "+30分",
  quick1h: "+1小时",
  welcome1: "点击右上角图钉可切换「置顶悬浮」",
  welcome2: "切换到其他应用时自动半透明玻璃化，且待办清晰可读",
  langTooltip: "Switch to English",
};

const en: Strings = {
  today: "Today",
  allDone: "All done",
  remaining: (n) => `${n} left`,
  modeDesktop: "Desktop",
  modePinned: "Pinned",
  pinTooltip: (pinned) =>
    pinned ? "Pinned on top (click for desktop mode)" : "Desktop mode (click to pin on top)",
  prevDay: "Previous day",
  nextDay: "Next day",
  carryOverPrompt: (n) => `${n} unfinished from earlier`,
  carryOverBtn: "Move to Today",
  emptyToday: "Nothing planned today",
  emptyOther: "No plans for this day",
  emptyHint: "Type below and press Enter to add",
  inputPlaceholder: "Add a plan for today...",
  reminderTooltip: "Set reminder time",
  reminderTitle: "GlassMemo Reminder",
  done: "Done",
  snooze5m: "+5m",
  edit: "Edit",
  del: "Delete",
  save: "Save",
  cancel: "Cancel",
  quick10m: "+10m",
  quick30m: "+30m",
  quick1h: "+1h",
  welcome1: "Click the pin icon to float always-on-top",
  welcome2: "Fades into frosted glass when unfocused while keeping tasks readable",
  langTooltip: "切换中文",
};

export function getStrings(lang: Lang): Strings {
  return lang === "zh" ? zh : en;
}

export function formatDateHeader(date: Date, lang: Lang): { title: string; weekday: string } {
  if (lang === "zh") {
    const m = date.getMonth() + 1;
    const d = date.getDate();
    const days = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    return { title: `${m}月${d}日`, weekday: days[date.getDay()] };
  }
  const title = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  return { title, weekday };
}
