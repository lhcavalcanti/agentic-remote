import AgenticKit
import Foundation

@MainActor enum PhoneMaintenance {
    static func install(
        _ service: PhoneTunnelRuntime, runtime: PhoneRuntime, profile: Profile, logins: NativeLogins?,
        remember: @escaping @MainActor @Sendable () -> Bool, current: @escaping @MainActor () -> Bool
    ) {
        #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
        guard let logins, let origin = profile.origin else { return }
        let pairing = PhonePairing(profile: profile.id, origin: origin.url)
        runtime.maintainTunnel = {
            guard current(), !Task.isCancelled else { return }
            do {
                let keys = try await pairing.load()
                guard current(), !Task.isCancelled else { return }
                guard let keys else { service.cannotReadPairing(); return }
                await service.poll(profile: profile, logins: logins, device: keys.device, issuer: keys.issuer,
                                   current: current, rememberPhone: remember)
            } catch {
                guard current(), !Task.isCancelled else { return }
                service.cannotReadPairing()
            }

        }
        #endif
    }
}

extension PhoneModel {
    var tunnelNoticeTitle: String {
        if loggingIn { return "Signing in…" }
        if issue?.hasPrefix("Sign-in didn't finish.") == true { return "Sign-in didn't finish" }
        if needsHubOwner {
            return current.hubProblem?.code == "owner-login" ? "Hub sign-in needs attention" : "Hub needs attention"
        }
        if space.origin == nil { return "Sign-in expired" }
        switch current.tunnel?.issue?.code {
        case "owner-login": return "Hub sign-in needs attention"
        case "pairing-changed", "pairing-unavailable": return "Pairing needs attention"
        default: break
        }
        return current.tunnel?.issue?.code == "maintenance-offline" ? "Connection check pending" : "Connection needs attention"
    }
}
