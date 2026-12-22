import { Descendant, Transforms } from "slate";
import { withVue, Editable, Slate, createVueEditor } from "slate-vue3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

const mount = (container: HTMLElement) => {
  const editor = withVue(createVueEditor());
  const initialValue: Descendant[] = [{ children: [{ text: "a" }] }];

  const root = createApp({
    render() {
      return h(Slate, { editor, initialValue }, () => h(Editable));
    },
  });

  root.mount(container);

  return { editor, root };
};

const flushMicrotasks = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

describe("rendering changes inside a shadow root", () => {
  const actEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;

  beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = false;
  });

  afterEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = actEnvironment;
    document.body.innerHTML = "";
  });

  it("renders a change before the next task", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadowRoot.appendChild(container);
    const { editor, root } = mount(container);

    Transforms.insertText(editor, "b", { at: { path: [0, 0], offset: 1 } });
    await flushMicrotasks();

    expect(container.textContent).toBe("ab");
    root.unmount();
  });

  it("keeps default priority outside a shadow root", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const { editor, root } = mount(container);

    Transforms.insertText(editor, "b", { at: { path: [0, 0], offset: 1 } });
    await flushMicrotasks();

    expect(container.textContent).toBe("a");
    root.unmount();
  });
});
