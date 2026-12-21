import Foundation

extension Computer {
    package var supportsHostHistory: Bool { online && hostTelemetry?.enabled == true && hostTelemetry?.version == 1 }
}

package struct HubMinute: Decodable, Identifiable, Sendable {
    package struct Metric: Decodable, Sendable {
        package let min, avg, max: Double
        var valid: Bool { min >= 0 && min <= max && avg >= 0 && min - avg <= max * 1e-12 && avg - max <= max * 1e-12 }
    }
    package let at: String
    package let samples: Int
    package let cpuPercent, memoryUsedBytes, netRxBytesPerSec, netTxBytesPerSec: Metric?
    package var id: String { at }
    package var date: Date? { try? Date(at, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true)) }
    var valid: Bool {
        samples > 0 && date != nil &&
        (cpuPercent?.max ?? 0) <= 100 &&
        [cpuPercent, memoryUsedBytes, netRxBytesPerSec, netTxBytesPerSec].compactMap { $0 }.allSatisfy(\.valid)
    }
}

extension Workspace {
    package func hostHistory(_ machine: Computer, access: HubAdminAccess) async -> [HubMinute]? {
        guard machine.supportsHostHistory else { return nil }
        return await adminAction(access, .hosts) { hub in
            let current = try await hub.currentMachine(machine.id, generation: machine.lifecycleGeneration)
            guard current.supportsHostHistory else { throw HubError.changed }
            let path = "computers/\(Origin.encode(machine.id))/host/history?range=24h"
            let minutes: [HubMinute] = try await hub.request(path)
            guard minutes.count <= 1440, minutes.allSatisfy(\.valid),
                  Set(minutes.map(\.at)).count == minutes.count else { throw HubError.malformed }
            // The history response is a bare array, with no owner identity.
            _ = try await hub.currentMachine(machine.id, generation: machine.lifecycleGeneration)
            return minutes
        }
    }
}
