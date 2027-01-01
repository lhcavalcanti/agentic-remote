import AgenticKit
import CryptoKit
import Foundation

private func phoneEnrollmentCodecChecks() throws {
    let qr = "ARPHONE:380/E9100UP5K.R7WE QETX504E ND7%E43FZ249E4SP42$4L35+E5EQ5X$5746QF60R6J%6%47CG7VR75*7100KB0*M0DY0W016C1PN1:Y1I12$C2BO2UZ2423ND3.O3G 3KJ0M03WVUZQ5J49S*N/:SIYKGTU%J0*EG1XTTFK8HKF$81EJF3"
    let now = Date(timeIntervalSince1970: 1_800_000_001)
    let enrollment = try PhoneEnrollment(qr: qr, now: now)
    precondition(enrollment.origin.url.absoluteString == "https://test-work-4317.usw2.devtunnels.ms")
    var scalar = [UInt8](repeating: 0, count: 32)
    scalar[31] = 2
    let device = try P256.KeyAgreement.PrivateKey(rawRepresentation: Data(scalar))
    let proposal = try enrollment.proposal(device: device.publicKey)
    precondition(proposal.mac == "XKN7mmfWsoWYSaCkn4gScH0O4iP6WffKsT_AixpbFPI")
    precondition(proposal.comparison == "1426-5289-2928")
    let digest = try proposal.digest()
    precondition(digest == "d92521458d2fd86e27172dcbfa4b0c6defdb092e25d691bceedd67f64a6f41bf")
    for invalid in ["ARPHONE:0", "ARPHONE::::", "ARPHONE:aa", "ARPHONE:0000", qr + "00"] {
        precondition((try? PhoneEnrollment(qr: invalid, now: now)) == nil)
    }
}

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
    try phoneEnrollmentCodecChecks()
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
