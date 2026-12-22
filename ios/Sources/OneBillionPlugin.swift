import OneBillionPush
import Tauri
import UIKit

private struct ListenArgs: Decodable {
    let event: String
}

/// The bridge to 1billion-swift. It has no push logic of its own.
@MainActor
final class OneBillionPlugin: Plugin {
    @objc func permission(_ invoke: Invoke) {
        Task { invoke.resolve(await OneBillionPush.shared.permission().rawValue) }
    }

    @objc func requestPermission(_ invoke: Invoke) {
        Task {
            do {
                invoke.resolve(try await OneBillionPush.shared.requestPermission().rawValue)
            } catch {
                invoke.reject(error.localizedDescription)
            }
        }
    }

    @objc func register(_ invoke: Invoke) {
        Task {
            do {
                invoke.resolve(try await OneBillionPush.shared.register())
            } catch {
                invoke.reject(error.localizedDescription)
            }
        }
    }

    @objc func unregister(_ invoke: Invoke) {
        OneBillionPush.shared.unregister()
        invoke.resolve()
    }

    /// The page calls it after its listener is ready. Until then, the SDK keeps the events.
    @objc func listen(_ invoke: Invoke) throws {
        let event = try invoke.parseArgs(ListenArgs.self).event
        let send: (PushNotification) -> Void = { [weak self] push in try? self?.trigger(event, data: push) }

        switch event {
        case "received": OneBillionPush.shared.onReceived = send
        case "tapped": OneBillionPush.shared.onTapped = send
        default: return invoke.reject("there is no event \(event)")
        }

        invoke.resolve()
    }
}

/// Tauri calls it during the launch of the app, which is the time that `start` needs.
@_cdecl("init_plugin_onebillion")
func initPlugin() -> Plugin {
    MainActor.assumeIsolated {
        OneBillionPush.shared.start()

        return OneBillionPlugin()
    }
}
