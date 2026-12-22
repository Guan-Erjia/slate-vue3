import { render } from "@testing-library/vue";
import {
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type ShallowRef,
} from "vue";
import { describe, expect, test, vi } from "vitest";
import { isEqual } from "lodash-es";
import { Transforms } from "slate";
import { withVue, Editable, Slate, createVueEditor } from "slate-vue3";
import { useSlateSelector } from "../hooks/use-slate-selector";

describe("useSlateSelector", () => {
  test("should use equality function when selector changes", async () => {
    const editor = withVue(createVueEditor());
    editor.children = [{ type: "block", children: [{ text: "test" }] }];

    const callback1 = vi.fn(() => []);
    const callback2 = vi.fn(() => []);

    let selected!: ShallowRef<unknown[]>;
    const callback = shallowRef(callback1);

    const Probe = defineComponent({
      props: ["callback"],
      setup(props: { callback: () => unknown[] }) {
        selected = useSlateSelector(() => props.callback(), isEqual);
        return () => null;
      },
    });

    render(Slate, {
      props: {
        editor,
      },
      slots: {
        default: () => [h(Editable), h(Probe, { callback: callback.value })],
      },
    });

    expect(callback1).toHaveBeenCalledTimes(1);

    const firstResult = selected.value;

    Transforms.insertText(editor, "!", { at: { path: [0, 0], offset: 4 } });
    await nextTick();

    expect(callback1).toHaveBeenCalledTimes(2);

    expect(firstResult).toBe(selected.value);

    expect(callback2).toHaveBeenCalledTimes(0);

    callback.value = callback2;
    await nextTick();

    expect(callback1).toHaveBeenCalledTimes(2);
    expect(callback2).toHaveBeenCalledTimes(1);

    expect(firstResult).toBe(selected.value);
  });

  test("discards queued updates when a deferred selector unmounts", async () => {
    const editor = withVue(createVueEditor());
    const initialValue = [{ children: [{ text: "test" }] }];
    const activeSelector = vi.fn(() => false);
    const removedSelector = vi.fn(() => false);
    const showRemovedSelector = ref(true);
    const showEditable = ref(false);

    const DeferredSelector = defineComponent({
      props: {
        selector: { type: Function, required: true },
      },
      setup(props) {
        useSlateSelector(() => props.selector(), undefined, { deferred: true });
        return () => null;
      },
    });

    const RenderSlate = defineComponent({
      setup() {
        return () =>
          h(
            Slate,
            { editor, initialValue },
            {
              default: () => [
                h(DeferredSelector, {
                  key: "active",
                  selector: activeSelector,
                }),
                showRemovedSelector.value &&
                  h(DeferredSelector, {
                    key: "removed",
                    selector: removedSelector,
                  }),
                showEditable.value && h(Editable),
              ],
            },
          );
      },
    });

    render(RenderSlate);
    activeSelector.mockClear();
    removedSelector.mockClear();

    Transforms.insertText(editor, "!", { at: { path: [0, 0], offset: 4 } });
    await nextTick();
    expect(activeSelector).not.toHaveBeenCalled();
    expect(removedSelector).not.toHaveBeenCalled();

    showRemovedSelector.value = false;
    await nextTick();
    showEditable.value = true;
    await nextTick();

    expect(activeSelector).toHaveBeenCalledTimes(1);
    expect(removedSelector).not.toHaveBeenCalled();
  });
});
