import { addPluginListener, invoke } from "@tauri-apps/api/core"

export const VERSION = "0.0.0"

/** What the person decided about notifications. `unsupported`: a desktop has no push here. */
export type Permission = "granted" | "denied" | "prompt" | "unsupported"

/** The device, as your backend registers it: `POST /push/devices` takes these fields and a `user_id`. */
export interface Device {
  token: string
  platform: "ios" | "android"
  /** A development build for iOS: Apple has another server for it. */
  sandbox: boolean
}

export interface Notification {
  title: string
  body: string
  data: Record<string, string>
}

export type PushErrorCode = "unsupported" | "failed"

export class PushError extends Error {
  readonly code: PushErrorCode

  constructor(code: PushErrorCode, message: string, options?: ErrorOptions) {
    super(message, options)

    this.name = "PushError"
    this.code = code
  }
}

export function permission(): Promise<Permission> {
  return call("permission")
}

/** Asks the person. The system asks one time only: after an answer, it gives the same one. */
export function requestPermission(): Promise<Permission> {
  return call("request_permission")
}

/**
 * Asks for the permission when nobody answered yet, and returns the device. It is `null` when the person
 * said no, which is an answer and not an error.
 *
 * Call it at each start of the app too, when the permission is `granted`: it asks nothing then, and the
 * token can be another one.
 */
export function register(): Promise<Device | null> {
  return call("register")
}

/** The sign-out: this device stops to receive. Remove its token in your backend too. */
export function unregister(): Promise<void> {
  return call("unregister")
}

/** A push that arrived with the app open. The function that it gives stops the listener. */
export function onReceived(listener: (notification: Notification) => void): Promise<() => Promise<void>> {
  return listen("received", listener)
}

/** A tap on a push, also the one that opened the app. */
export function onTapped(listener: (notification: Notification) => void): Promise<() => Promise<void>> {
  return listen("tapped", listener)
}

async function listen(event: string, listener: (notification: Notification) => void): Promise<() => Promise<void>> {
  const added = await addPluginListener("onebillion", event, listener)

  // Only now the native side gives the events that it kept.
  await call("listen", { event })

  return () => added.unregister()
}

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(`plugin:onebillion|${command}`, args)
  } catch (error) {
    if (error === "unsupported") throw new PushError("unsupported", "push works only on iOS and Android", { cause: error })

    throw new PushError("failed", reason(error), { cause: error })
  }
}

/** The native side of a phone gives an object with a message, and Rust gives a text. */
function reason(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error) return String(error.message)

  return String(error)
}
