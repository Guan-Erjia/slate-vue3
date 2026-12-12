import { RouteRecordRaw } from "vue-router";

export const INTRODUCTION_RECORD: RouteRecordRaw[] = [
  {
    name: "get-start",
    path: "get-start",
    component: () => import("./pages/introduction/get-start.vue"),
  },
  {
    name: "what-difference",
    path: "what-difference",
    component: () => import("./pages/introduction/what-difference.vue"),
  },
];

export const COMPONENTS_RECORD: RouteRecordRaw[] = [
  {
    name: "<Slate />",
    path: "slate",
    component: () => import("./pages/comps/slate.vue"),
  },
  {
    name: "<Editable />",
    path: "editable",
    component: () => import("./pages/comps/editable.vue"),
  },
];

export const HOOKS_RECORD: RouteRecordRaw[] = [
  {
    name: "use-editor",
    path: "use-editor",
    component: () => import("./pages/hooks/use-editor.vue"),
  },
  {
    name: "use-element",
    path: "use-element",
    component: () => import("./pages/hooks/use-element.vue"),
  },
  {
    name: "use-composing",
    path: "use-composing",
    component: () => import("./pages/hooks/use-composing.vue"),
  },
  {
    name: "use-focused",
    path: "use-focused",
    component: () => import("./pages/hooks/use-focused.vue"),
  },
  {
    name: "use-read-only",
    path: "use-read-only",
    component: () => import("./pages/hooks/use-read-only.vue"),
  },
  {
    name: "use-selected",
    path: "use-selected",
    component: () => import("./pages/hooks/use-selected.vue"),
  },
  {
    name: "use-selection",
    path: "use-selection",
    component: () => import("./pages/hooks/use-selection.vue"),
  },
  {
    name: "use-inherit-ref",
    path: "use-inherit-ref",
    component: () => import("./pages/hooks/use-inherit-ref.vue"),
  },
  {
    name: "use-slate-selector",
    path: "use-slate-selector",
    component: () => import("./pages/hooks/use-slate-selector.vue"),
  },
];

export const PACKAGES_RECORD: RouteRecordRaw[] = [
  {
    name: "slate-vue3/dom",
    path: "slate-dom",
    component: () => import("./pages/packages/dom.vue"),
  },
  {
    name: "slate-vue3/yjs",
    path: "slate-yjs",
    component: () => import("./pages/packages/yjs.vue"),
  },
];

export const EXAMPLE_RECORD: RouteRecordRaw[] = [
  {
    name: "richtext",
    path: "richtext",
    component: () => import("./pages/examples/richtext/index.vue"),
  },
  {
    name: "controlled-value",
    path: "controlled-value",
    component: () => import("./pages/examples/controlled-value/index.vue"),
  },
  {
    name: "remote-simple",
    path: "remote-simple",
    component: () => import("./pages/examples/remote-simple/index.vue"),
  },
  {
    name: "remote-cursor",
    path: "remote-cursor",
    component: () => import("./pages/examples/remote-cursor/index.vue"),
  },
  {
    name: "remote-decorate-cursor",
    path: "remote-decorate-cursor",
    component: () =>
      import("./pages/examples/remote-decorate-cursor/index.vue"),
  },
  {
    name: "collaboration",
    path: "collaboration",
    component: () => import("./pages/examples/collaboration/index.vue"),
  },
  {
    name: "check-lists",
    path: "check-lists",
    component: () => import("./pages/examples/check-lists/index.vue"),
  },
  {
    name: "decorations-async",
    path: "decorations-async",
    component: () => import("./pages/examples/decorations-async/index.vue"),
  },
  {
    name: "editable-voids",
    path: "editable-voids",
    component: () => import("./pages/examples/editable-voids/index.vue"),
  },
  {
    name: "embeds",
    path: "embeds",
    component: () => import("./pages/examples/embeds/index.vue"),
  },
  {
    name: "code-highlighting",
    path: "code-highlighting",
    component: () => import("./pages/examples/code-highlighting/index.vue"),
  },
  {
    name: "cursor-segmentation",
    path: "cursor-segmentation",
    component: () => import("./pages/examples/cursor-segmentation/index.vue"),
  },
  {
    name: "forced-layout",
    path: "forced-layout",
    component: () => import("./pages/examples/forced-layout/index.vue"),
  },
  {
    name: "hovering-toolbar",
    path: "hovering-toolbar",
    component: () => import("./pages/examples/hovering-toolbar/index.vue"),
  },
  {
    name: "huge-document",
    path: "huge-document",
    component: () => import("./pages/examples/huge-document/index.vue"),
  },
  {
    name: "with-chunks",
    path: "with-chunks",
    component: () => import("./pages/examples/with-chunks/index.vue"),
  },
  {
    name: "images",
    path: "images",
    component: () => import("./pages/examples/images/index.vue"),
  },
  {
    name: "inline-void-input",
    path: "inline-void-input",
    component: () => import("./pages/examples/inline-void-input/index.vue"),
  },
  {
    name: "inlines",
    path: "inlines",
    component: () => import("./pages/examples/inlines/index.vue"),
  },
  {
    name: "input-events",
    path: "input-events",
    component: () => import("./pages/examples/input-events/index.vue"),
  },
  {
    name: "insert-text-noop",
    path: "insert-text-noop",
    component: () => import("./pages/examples/insert-text-noop/index.vue"),
  },
  {
    name: "markdown-preview",
    path: "markdown-preview",
    component: () => import("./pages/examples/markdown-preview/index.vue"),
  },
  {
    name: "markdown-shortcuts",
    path: "markdown-shortcuts",
    component: () => import("./pages/examples/markdown-shortcuts/index.vue"),
  },
  {
    name: "markdown-sync",
    path: "markdown-sync",
    component: () => import("./pages/examples/markdown-sync/index.vue"),
  },
  {
    name: "mentions",
    path: "mentions",
    component: () => import("./pages/examples/mentions/index.vue"),
  },
  {
    name: "paste-html",
    path: "paste-html",
    component: () => import("./pages/examples/paste-html/index.vue"),
  },
  {
    name: "prefix",
    path: "prefix",
    component: () => import("./pages/examples/prefix/index.vue"),
  },
  {
    name: "plaintext",
    path: "plaintext",
    component: () => import("./pages/examples/plaintext/index.vue"),
  },
  {
    name: "read-only",
    path: "read-only",
    component: () => import("./pages/examples/read-only/index.vue"),
  },
  {
    name: "search-highlighting",
    path: "search-highlighting",
    component: () => import("./pages/examples/search-highlighting/index.vue"),
  },
  {
    name: "shadow-dom",
    path: "shadow-dom",
    component: () => import("./pages/examples/shadow-dom/index.vue"),
  },
  {
    name: "styling",
    path: "styling",
    component: () => import("./pages/examples/styling/index.vue"),
  },
  {
    name: "tables",
    path: "tables",
    component: () => import("./pages/examples/tables/index.vue"),
  },
  {
    name: "render-in-iframe",
    path: "render-in-iframe",
    component: () => import("./pages/examples/render-in-iframe/index.vue"),
  },
  {
    name: "custom-placeholder",
    path: "custom-placeholder",
    component: () => import("./pages/examples/custom-placeholder/index.vue"),
  },
];

export const PLAYWRIGHT_RECORD: RouteRecordRaw[] = [
  {
    name: "editable-islands",
    path: "editable-islands",
    component: () => import("./pages/playwright/editable-islands.vue"),
  },
  {
    name: "inline-boundaries",
    path: "inline-boundaries",
    component: () => import("./pages/playwright/inline-boundaries.vue"),
  },
  {
    name: "onclick-selection",
    path: "onclick-selection",
    component: () => import("./pages/playwright/onclick-selection.vue"),
  },
  {
    name: "scroll-selection",
    path: "scroll-selection",
    component: () => import("./pages/playwright/scroll-selection.vue"),
  },
  {
    name: "triple-click",
    path: "triple-click",
    component: () => import("./pages/playwright/triple-click.vue"),
  },
  {
    name: "keyboard-focus",
    path: "keyboard-focus",
    component: () => import("./pages/playwright/keyboard-focus.vue"),
  },
];

export const ROUTES_RECORD: RouteRecordRaw[] = [
  {
    path: "/",
    redirect: "/introduction/get-start",
  },
  {
    name: "android-test",
    path: "/android-test",
    component: () => import("./pages/android/index.vue"),
  },
  {
    path: "/:catchAll(.*)",
    redirect: "/introduction/get-start",
  },
];
