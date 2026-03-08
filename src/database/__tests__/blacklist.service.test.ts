import { beforeEach, describe, expect, test } from "vitest";
import {
  addToBlacklist,
  getAllBlacklist,
  isBlacklisted,
  removeFromBlacklist,
} from "../blacklist.service";
import { getDb } from "../db";

describe("Blacklist Service", () => {
  beforeEach(() => {
    const db = getDb();
    db.exec("DELETE FROM blacklist");
  });

  test("debe agregar número a blacklist", () => {
    const result = addToBlacklist("+5491155555555");
    expect(result).toBe(true);
    expect(isBlacklisted("+5491155555555")).toBe(true);
  });

  test("debe verificar si número está bloqueado", () => {
    addToBlacklist("+5491155555555");
    expect(isBlacklisted("+5491155555555")).toBe(true);
  });

  test("debe listar todos los bloqueados", () => {
    addToBlacklist("+5491155555555");
    addToBlacklist("+5491166666666");
    const list = getAllBlacklist();
    expect(list).toHaveLength(2);
  });

  test("debe eliminar número de blacklist", () => {
    addToBlacklist("+5491155555555");
    const result = removeFromBlacklist("+5491155555555");
    expect(result).toBe(true);
    expect(isBlacklisted("+5491155555555")).toBe(false);
  });

  test("debe retornar false para número no bloqueado", () => {
    expect(isBlacklisted("+5491155555555")).toBe(false);
  });
});
