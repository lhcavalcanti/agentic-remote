#if os(macOS)
import Foundation

// Web build deeca6cd, config/oracle-voice-profiles.json: STT assets only.
// File hashes were measured inside those SHA-256-pinned archives. Never load
// user-supplied paths, alternate quantizations, test audio, scripts or voices.
package struct ASRAsset: Sendable, Identifiable {
    struct File: Sendable {
        let name: String
        let bytes: Int64
        let hash: String
        init(_ name: String, _ bytes: Int64, _ hash: String) {
            self.name = name
            self.bytes = bytes
            self.hash = hash
        }
    }

    package let id: String
    package let name: String
    package let description: String
    package let license: String
    package let licenseURL: URL
    let build: String
    package let bytes: Int64
    let hash: String
    let expanded: Int64
    let entries: Int
    let encoder: File
    let decoder: File
    let joiner: File
    let tokens: File
    var files: [File] { [encoder, decoder, joiner, tokens] }
    package var installedBytes: Int64 { files.reduce(0) { $0 + $1.bytes } }
    package var archiveName: String { build + ".tar.bz2" }
    package var url: URL {
        URL(string: "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/")!
            .appending(path: archiveName)
    }
    var locale: Locale { Locale(identifier: id == "zipformer-en" ? "en-US" : "mul") }
    var streaming: Bool { id != "parakeet-ultra" }
    var english: Bool { id == "zipformer-en" }

    package static let all = [
        ASRAsset(
            id: "zipformer-en", name: "Zipformer English",
            description: "English · Streaming · 20M int8 · 2023-02-17",
            license: "Apache 2.0", licenseURL: URL(string: "https://www.apache.org/licenses/LICENSE-2.0")!,
            build: "sherpa-onnx-streaming-zipformer-en-20M-2023-02-17", bytes: 127_887_156,
            hash: "9c559283e8498d3fe95913c79ca1cb454bb26281ac2b102b41306c7d752765d9",
            expanded: 136_398_588, entries: 15,
            encoder: File("encoder-epoch-99-avg-1.int8.onnx", 42_845_182, "3810755ce7c3ab26b42a8bcf39d191308fa27fb0f53358823ba46141d03b7eb3"),
            decoder: File("decoder-epoch-99-avg-1.onnx", 2_092_272, "45a7f940ecfb53d89fa270ad11b88b961e53a317203eb24b1c8e95ed208b0f30"),
            joiner: File("joiner-epoch-99-avg-1.int8.onnx", 259_572, "e085d73b593cf9b0707f370dbd656d58327d3fe36d80d849202ef81df02cb01e"),
            tokens: File("tokens.txt", 5_048, "49e3c2646595fd907228b3c6787069658f67b17377c60aeb8619c4551b2316fb")),
        ASRAsset(
            id: "nemotron-streaming", name: "Nemotron 3.5 streaming",
            description: "40 locales · Automatic language · 0.6B int8 · 160 ms · 2026-06-11",
            license: "OpenMDW 1.1", licenseURL: URL(string: "https://openmdw.ai/license/1-1/")!,
            build: "sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-160ms-int8-2026-06-11", bytes: 475_273_363,
            hash: "a81909a1780d84cff16d73c15e13e67d9d81d8839faf14870d507d8499f7a61a",
            expanded: 684_574_987, entries: 16,
            encoder: File("encoder.int8.onnx", 657_601_518, "e1b39e5e16bef578a54ed2fba5f031438e000cc36c3ea2ca49d55699d5baebd4"),
            decoder: File("decoder.int8.onnx", 14_978_075, "19f9c98fc6d0a2c33a65a43b36fdb2e914c26c0aa9764be3aebc502a1e982fb0"),
            joiner: File("joiner.int8.onnx", 9_504_438, "4101c7c679a0bc30483794b27a059e34e79232aa2068d78d51231a22c8b0d7ce"),
            tokens: File("tokens.txt", 131_440, "729cc103155bafa785f9cd45746cd41cabe97eab7182fc04d594129587958f8a")),
        ASRAsset(
            id: "parakeet-ultra", name: "Parakeet Ultra",
            description: "25 languages · Automatic language · Offline model with periodic previews · 0.6B int8",
            license: "CC BY 4.0", licenseURL: URL(string: "https://creativecommons.org/licenses/by/4.0/")!,
            build: "sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8", bytes: 487_134_290,
            hash: "d216b71d7f628b3f2f2a20ee7ead39ff0b075984959eb4bf6ddf8dc8da737c09",
            expanded: 671_342_366, entries: 11,
            encoder: File("encoder.int8.onnx", 652_282_345, "b43072e1b721f18a3df03fcfeb763ff7c4debdf29843598a3aba2f703e2780a3"),
            decoder: File("decoder.int8.onnx", 11_845_274, "1fab98fe6c12aded87d2da66272cc9e148d0a0044ce3850a12fe56302ec4a922"),
            joiner: File("joiner.int8.onnx", 6_355_277, "8a71aaccfdba3d451775507a889afd2257d2e754463fd81095a8c8f290f924c2"),
            tokens: File("tokens.txt", 93_939, "d58544679ea4bc6ac563d1f545eb7d474bd6cfa467f0a6e2c1dc1c7d37e3c35d"))
    ]
}
#endif
