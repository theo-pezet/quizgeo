// Python workspace content: modules and their exercises, in order.
import { MODULE0 } from "./module0.mjs";

export const MODULES = [MODULE0];
export const EXERCISES = MODULES.flatMap((m) => m.exercises.map((e) => ({ ...e, module: m.id })));
export const exerciseById = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
export const moduleOf = (id) => MODULES.find((m) => m.exercises.some((e) => e.id === id));
