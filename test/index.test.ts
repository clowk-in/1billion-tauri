import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { afterEach, beforeEach, test } from "node:test"
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks"
import { onTapped, permission, PushError, register, VERSION } from "../dist/index.js"

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8")

beforeEach(() => {
  Object.assign(globalThis, { window: globalThis })
})

afterEach(() => {
  clearMocks()
})

test("the npm package and the crate have one version", () => {
  assert.equal(VERSION, JSON.parse(read("../package.json")).version)
  assert.equal(VERSION, read("../Cargo.toml").match(/^version = "(.+)"$/m)?.[1])
})

test("the calls go to the plugin, and a no of the person is null", async () => {
  const calls: string[] = []

  mockIPC((command) => {
    calls.push(command)

    return command.endsWith("|permission") ? "denied" : null
  })

  assert.equal(await permission(), "denied")
  assert.equal(await register(), null)
  assert.deepEqual(calls, ["plugin:onebillion|permission", "plugin:onebillion|register"])
})

test("the errors have a code", async () => {
  const cases: [unknown, string, RegExp][] = [
    ["unsupported", "unsupported", /only on iOS and Android/],
    ["no network", "failed", /^no network$/],
    // The native side of a phone gives an object.
    [{ message: "no token" }, "failed", /^no token$/],
  ]

  for (const [answer, code, message] of cases) {
    mockIPC(() => {
      throw answer
    })

    await assert.rejects(register(), (error: PushError) => {
      return error instanceof PushError && error.code === code && message.test(error.message)
    })
  }
})

test("asks for the events that wait only after its listener is ready", async () => {
  const calls: string[] = []

  mockIPC((command) => void calls.push(command.replace("plugin:onebillion|", "")))

  const stop = await onTapped(() => {})

  await stop()

  assert.deepEqual(calls, ["register_listener", "listen", "remove_listener"])
})
