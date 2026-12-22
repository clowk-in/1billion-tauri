import { type Notification, onReceived, onTapped, register } from "../dist/index.js"

const show = (id: string, text: string) => {
  document.getElementById(id)!.textContent = text
}

const text = ({ title, body, data }: Notification) => `${title} ${body} ${JSON.stringify(data)}`

const button = document.getElementById("register")!

button.addEventListener("click", async () => {
  try {
    const device = await register()

    // Here an app sends the device to its backend.
    show("status", device ? `device ${device.token} ${device.platform} sandbox ${device.sandbox}` : "denied")
  } catch (error) {
    show("status", `error ${error}`)
  }
})

await onReceived((push) => show("received", `received ${text(push)}`))
await onTapped((push) => show("tapped", `tapped ${text(push)}`))

button.hidden = false
