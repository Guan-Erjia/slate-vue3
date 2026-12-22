import { BaseEditor, createEditor, Editor } from "slate";
import { ReactiveEditor } from "../utils/reactive-editor";
import { describe, expect, it } from "vitest";
import { createReactiveEditor } from "slate-vue3";

const editor = createReactiveEditor();
const editorCheck: Editor & ReactiveEditor = editor;

const withReactPlugin = <T extends Editor>(e: T) => e;
const pluginEditor = withReactPlugin(createEditor());
const pluginCheck: Editor & ReactiveEditor = pluginEditor;

const baseEditorOnly = (base: BaseEditor) => base;

describe("withReact types", () => {
  it("returns an editor with ReactEditor behavior", () => {
    expect(typeof editorCheck.getChunkSize).toBe("function");
    expect(typeof pluginCheck.getChunkSize).toBe("function");
    expect(typeof baseEditorOnly).toBe("function");
  });
});
