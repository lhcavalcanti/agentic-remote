// swift-tools-version: 6.2
import PackageDescription
import Foundation

// Packaging opts into the pinned static SDK prepared by scripts/asr-bundle.sh.
// SwiftPM itself never fetches binaries or speech models.
let withASR = ProcessInfo.processInfo.environment["AGENTIC_ASR_SDK"] == "1"
let sdk = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
    .appending(path: ".build/asr-proof/sdk-v2.0.4").path
let asrLibraries = [
    "sherpa-onnx-c-api", "sherpa-onnx-core", "onnxruntime", "kaldi-native-fbank-core",
    "kissfft-float", "ssentencepiece_core", "utf8proc", "sherpa-onnx-fst", "sherpa-onnx-fstfar",
    "sherpa-onnx-fstngram", "sherpa-onnx-kaldifst-core", "kaldi-decoder-core",
    "kaldi-hmm-gmm-core", "kaldi-native-io-core"
]

let package = Package(
    name: "AgenticRemote",
    platforms: [.macOS(.v26), .iOS(.v26)],
    products: [
        .library(name: "AgenticKit", targets: ["AgenticKit"]),
        .library(name: "PhoneUI", targets: ["PhoneUI"])
    ],
    targets: [
        .target(name: "CNativeASR",
                cxxSettings: withASR ? [.define("AGENTIC_ASR_SDK"), .unsafeFlags(["-I", sdk])] : [],
                linkerSettings: [.linkedLibrary("archive")] + (withASR
                    ? [.unsafeFlags(asrLibraries.map { "\(sdk)/lib/lib\($0).a" })] : [])),
        .target(name: "AgenticKit", dependencies: [
            .target(name: "CNativeASR", condition: .when(platforms: [.macOS]))
        ]),
        .target(name: "PhoneUI", dependencies: ["AgenticKit"], resources: [.copy("Renderer")]),
        .executableTarget(name: "PhoneChecks", dependencies: ["AgenticKit", "PhoneUI"], path: "Tests/PhoneChecks"),
        .target(name: "LoginKit", dependencies: ["AgenticKit"]),
        .executableTarget(name: "TunnelLogin", dependencies: ["LoginKit", "AgenticKit"]),
        .executableTarget(name: "LoginChecks", dependencies: ["LoginKit", "AgenticKit", "HubWeb", "PhoneUI"], path: "Tests/LoginChecks"),
        .target(name: "HubWeb", dependencies: ["AgenticKit"]),
        .executableTarget(name: "AgenticRemote", dependencies: ["AgenticKit", "HubWeb", "LoginKit"]),
        .executableTarget(name: "ASRProof", dependencies: ["AgenticKit"], path: "Tests/ASRProof"),
        .executableTarget(name: "WebChecks", dependencies: ["AgenticKit", "HubWeb"], path: "Tests/WebChecks"),
        .executableTarget(name: "Checks", dependencies: ["AgenticKit", "HubWeb"], path: "Tests/Checks")
    ]
)
