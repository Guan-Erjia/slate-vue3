import { withVue } from "../plugin/with-vue";
import { withDOM } from "slate-vue3/dom";
import { createVueEditor } from "./createVueEditor";

export const createReactiveEditor = (
  clipboardFormatKey = "x-slate-fragment",
) => {
  return withVue(withDOM(createVueEditor(), clipboardFormatKey));
};
