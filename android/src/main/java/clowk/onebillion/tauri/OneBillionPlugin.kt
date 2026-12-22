package clowk.onebillion.tauri

import android.app.Activity
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import clowk.onebillion.push.OneBillionPush
import clowk.onebillion.push.Permission
import clowk.onebillion.push.PushException
import clowk.onebillion.push.PushNotification
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch

@InvokeArg
internal class ListenArgs {
    lateinit var event: String
}

/** The bridge to 1billion-kotlin. It has no push logic of its own. */
@TauriPlugin
class OneBillionPlugin(activity: Activity) : Plugin(activity) {
    private val scope = MainScope()

    @Command
    fun permission(invoke: Invoke) = invoke.resolveObject(OneBillionPush.permission().js)

    @Command
    fun requestPermission(invoke: Invoke) = answer(invoke) {
        invoke.resolveObject(OneBillionPush.requestPermission().js)
    }

    @Command
    fun register(invoke: Invoke) = answer(invoke) {
        val device = OneBillionPush.register()

        // With no value, the page gets null. A null in resolve is an empty object there.
        if (device == null) return@answer invoke.resolve()

        val js = JSObject()
        js.put("token", device.token)
        js.put("platform", device.platform)
        js.put("sandbox", device.sandbox)

        invoke.resolve(js)
    }

    @Command
    fun unregister(invoke: Invoke) = answer(invoke) {
        OneBillionPush.unregister()
        invoke.resolve()
    }

    /** The page calls it after its listener is ready. Until then, the SDK keeps the events. */
    @Command
    fun listen(invoke: Invoke) {
        val event = invoke.parseArgs(ListenArgs::class.java).event
        val send = { push: PushNotification -> trigger(event, push.js) }

        scope.launch {
            when (event) {
                "received" -> OneBillionPush.onReceived = send
                "tapped" -> OneBillionPush.onTapped = send
                else -> return@launch invoke.reject("there is no event $event")
            }

            invoke.resolve()
        }
    }

    private fun answer(invoke: Invoke, call: suspend () -> Unit) {
        scope.launch {
            try {
                call()
            } catch (error: PushException) {
                invoke.reject(error.message)
            }
        }
    }
}

private val Permission.js get() = name.lowercase()

private val PushNotification.js: JSObject
    get() {
        val data = JSObject()
        this.data.forEach { (key, value) -> data.put(key, value) }

        val js = JSObject()
        js.put("title", title)
        js.put("body", body)
        js.put("data", data)

        return js
    }
