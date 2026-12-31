import AgenticKit
import CryptoKit
import Foundation

@MainActor private final class EnrollmentFixtureVault: LoginVault {
    var bytes: Data?
    var saved = 0
    func load(_ id: UUID) throws -> Data? { bytes }
    func save(_ data: Data, id: UUID, paired: Bool) throws {
        precondition(paired, "enrollment requires device-only passcode-protected storage")
        bytes = data
        saved += 1
    }
    func remove(_ id: UUID) throws { bytes = nil }
}

@MainActor private final class EnrollmentFixtureBrowser: PhoneLoginBrowser {
    var url: URL?
    func authenticate(_ url: URL, proof: String?) async throws -> URL { self.url = url; throw CancellationError() }
    func cancel() {}
}

@MainActor func phoneEnrollmentRequests() async throws {
    struct Input: Decodable { let qr: String?; let issuer: String?; let reply: String?; let normal: Bool? }
    struct Output: Encodable {
        let request: PhoneEnrollmentSession.Request?
        let error: String?
        let saved: Int
        let uncertain: Bool
        let data: Data?
    }
    let device = P256.KeyAgreement.PrivateKey()
    let profile = UUID()
    let vault = EnrollmentFixtureVault()
    let session = PhoneEnrollmentSession(profile: profile, storage: vault)
    var lastRequest: PhoneEnrollmentSession.Request?
    while let line = readLine() {
        let input = try JSONDecoder().decode(Input.self, from: Data(line.utf8))
        if input.normal == true, let lastRequest {
            let browser = EnrollmentFixtureBrowser()
            let runtime = PhoneTunnelRuntime(profile: profile, storage: EnrollmentFixtureVault(), enrollmentStorage: vault)
            do {
                _ = try await runtime.authorize(Origin(lastRequest.proposal.origin).tunnel!, device: device,
                    issuer: lastRequest.proposal.issuer, browser: browser, current: { true }, rememberPhone: { true })
                preconditionFailure("fixture browser must cancel before submission")
            } catch is CancellationError {}
            let state = URLComponents(url: browser.url!, resolvingAgainstBaseURL: false)!.queryItems!.first { $0.name == "state" }!.value!
            FileHandle.standardOutput.write(try JSONEncoder().encode(["normalState": state]) + Data([10]))
            continue
        }
        var request: PhoneEnrollmentSession.Request?, failure: String?, data: Data?
        do {
            if let reply = input.reply, let lastRequest {
                data = try session.open(URL(string: reply)!, request: lastRequest, device: device)
            } else {
                let invitation = try PhoneEnrollment(qr: input.qr!)
                request = try session.begin(invitation, tunnel: invitation.origin.tunnel!, device: device, existingIssuer: input.issuer)
                lastRequest = request
            }
        } catch let error as PhoneEnrollmentSession.Failure { failure = error.rawValue }
        catch { failure = "invalid" }
        let output = Output(request: request, error: failure, saved: vault.saved, uncertain: try session.isPending(), data: data)
        FileHandle.standardOutput.write(try JSONEncoder().encode(output) + Data([10]))
    }
}
