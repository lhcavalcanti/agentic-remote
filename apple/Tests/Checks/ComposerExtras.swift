import AgenticKit
import Foundation
import ImageIO
import CoreText
import UniformTypeIdentifiers

private func picture(_ type: UTType, width: Int = 2, height: Int = 3, frames: Int = 1) throws -> Data {
    let data = NSMutableData()
    guard let image = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
                                bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(),
                                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?.makeImage(),
          let destination = CGImageDestinationCreateWithData(data, type.identifier as CFString, frames, nil)
    else { throw Failure(description: "Could not create synthetic image") }
    for _ in 0..<frames {
        CGImageDestinationAddImage(destination, image, [
            kCGImagePropertyTIFFDictionary: [kCGImagePropertyTIFFArtist: "synthetic private metadata"]
        ] as CFDictionary)
    }
    try check(CGImageDestinationFinalize(destination), "Synthetic image encoding")
    return data as Data
}

@MainActor private func imageChecks() async throws {
    let tiff = try picture(.tiff)
    let png = try picture(.png)
    let bytes = try JSONSerialization.data(withJSONObject: ["name":"test.png","path":"test.png","kind":"image",
                                                             "base64": png.base64EncodedString()])
    let inline = try JSONDecoder().decode(AgenticKit.Preview.self, from: bytes)
    let image = await inline.rasterThumbnail()
    try check(image?.width == 2 && image?.height == 3, "embedded PNG was not decoded")
    let pdf = NSMutableData()
    var box = CGRect(x: 0, y: 0, width: 600, height: 800)
    let context = try CGContext(consumer: try CGDataConsumer(data: pdf).unwrap(), mediaBox: &box, nil).unwrap()
    context.beginPDFPage(nil)
    context.fill(box)
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: "Trail notes",
        attributes: [NSAttributedString.Key(kCTFontAttributeName as String): CTFontCreateWithName("Helvetica" as CFString, 18, nil)]))
    context.textPosition = CGPoint(x: 32, y: 600)
    context.setFillColor(gray: 1, alpha: 1)
    CTLineDraw(line, context)
    context.endPDFPage()
    context.closePDF()
    let encoded = try JSONSerialization.data(withJSONObject: ["name":"file.pdf","path":"file.pdf","kind":"pdf",
                                                               "base64":(pdf as Data).base64EncodedString()])
    let document = try JSONDecoder().decode(AgenticKit.Preview.self, from: encoded)
    let page = try await document.renderPage(0).unwrap()
    try check(page.pages == 1 && page.image.height <= 1280, "unbounded PDF render")
    let pixels = try (page.image.dataProvider?.data).unwrap()
    let edge = try CFDataGetBytePtr(pixels).unwrap() + 8 * page.image.bytesPerRow + 8 * 4
    try check(edge[0] == 0 && edge[1] == 0 && edge[2] == 0, "PDF page did not fill the preview canvas")
    try check(await document.renderPage(1) == nil, "bad page accepted")
    let extracted = await document.pageText(0)
    try check(extracted?.contains("Trail notes") == true, "page text not selectable")
    func preview(_ file: String, _ bytes: Data) async throws -> CGImage? {
        let value = try JSONSerialization.data(withJSONObject: ["name": file, "path": file, "kind": "image",
                                                                 "base64": bytes.base64EncodedString()])
        return try await JSONDecoder().decode(AgenticKit.Preview.self, from: value).rasterThumbnail()
    }
    let tall = try await preview("page.png", picture(.png, width: 50, height: 9_000))
    try check(tall?.height == 1280, "tall screenshot was not downsampled")
    let demo = try await preview("demo.gif", picture(.gif, width: 800, height: 600, frames: 40))
    try check(demo?.width == 800 && demo?.height == 600, "GIF first frame preview rejected")
    try check(try await preview("mismatch.jpg", png) == nil, "preview accepted a mismatched file type")
    for (bytes, type) in [(tiff, UTType.tiff), (png, .png), (try picture(.jpeg), .jpeg)] {
        let file = try await Attachment.transferred(bytes, type: type, tunnel: false, oracle: true)
        try check(file.name.hasSuffix(".png") && file.size > 0, "Raw image was not normalized to PNG")
    }
    for (bytes, type) in [(Data(), UTType.png), (Data("not a picture".utf8), .png), (png, .jpeg),
                          (tiff, .data), (try picture(.tiff, frames: 2), .tiff),
                          (try picture(.png, width: 8_193), .png),
                          (Data(repeating: 0, count: 16_000_001), .png)] {
        try await refused("unsafe pasted \(type)") {
            try await Attachment.pastedImage(bytes, type: type, tunnel: true)
        }
    }
    try await refused("image bytes disagree with the filename") {
        try Attachment.imported(name: "preview.jpg", bytes: png, tunnel: false)
    }
    try await refused("Oracle binary masquerading as code") {
        try Attachment.imported(name: "notes.swift", bytes: Data([0]), tunnel: false, oracle: true)
    }
    try await refused("Combining mark hid multipart delimiter") {
        try Attachment.imported(name: "notes\"\u{301}.txt", bytes: Data([65]), tunnel: false)
    }
    try await refused("Text coerced into an attachment") {
        try await Attachment.transferred(Data("text".utf8), type: .plainText, tunnel: false, oracle: false)
    }
    let text = try Attachment.imported(name: "notes.txt", bytes: Data("draft".utf8), tunnel: false)
    try check(text.size == 5, "Text file import")
    for value in ["https://example.invalid/notes.txt", "file://host/share/a.txt", "file:relative.txt",
                  "file:///folder/a%00.txt", "file:///folder/a.txt?x", "file:////host/share/a.txt"] {
        try check(!Attachment.localFile(URL(string: value)!), "Accepted a non-local or ambiguous file URL")
    }
    try check(Attachment.localFile(URL(string: "file:///synthetic/foo%20bar.txt")!), "Rejected local file URL")
}

@MainActor func composerExtrasChecks(_ endpoint: Origin, _ mode: String) async throws {
    if mode == "images" { try await imageChecks(); return }
    if mode == "statusline-settings" { try await statuslineSettingsChecks(endpoint); return }
    let hub = Hub(endpoint)
    let space = Workspace(sample: false)
    space.beginConnection(client: hub)
    defer { space.disconnect() }
    await space.refresh()
    let owner = try space.selection.unwrap()
    let detail = try space.detail.unwrap()
    space.edit("parked draft", for: owner)
    let search = try await SentHistory.start(detail, owner: owner, query: "  nEEdle ")
    try check(search.loaded.map(\.id) == ["confirmed"], "Pending echo leaked into the active window")
    try check(search.remaining == 205, "Search changed the initial cursor")
    let read: @MainActor (SentCursor) async throws -> SentPage = { cursor in
        let page = try await cursor.read(using: hub)
        if mode == "generation" { await space.refresh() }
        return page
    }
    switch mode {
    case "local":
        break
    case "earlier":
        let result = try await search.next(in: space, read: read)
        try check(result.older.map(\.id) == ["middle", "before-answer", "early"],
                  "Missing full-text match, incorrect cross-page delivery proof, or leaked pending echo")
        try check(result.remaining == 0 && result.loaded.map(\.id) == ["confirmed"], "Lost loaded results")
    case "many":
        let first = try await search.next(in: space, read: read)
        try check(first.older.count == 100 && first.remaining == 105, "Unbounded result batch")
        let second = try await first.next(in: space, read: read)
        try check(second.older.count == 100 && second.remaining == 5, "Continuation repeated or accumulated old results")
        let last = try await second.next(in: space, read: read)
        try check(last.older.map(\.id) == ["m4", "m3", "m2", "m1", "m0"] && last.remaining == 0, "Truncated earlier search")
    case "switch", "cancel":
        let task = Task { try await search.next(in: space, read: read) }
        try await Task.sleep(for: .milliseconds(75))
        try check(!space.busy && !space.acting, "A passive search blocked composer actions")
        if mode == "switch" { space.select(Key(computer: "forge", session: "s-2")) }
        else { task.cancel() }
        do {
            _ = try await task.value
            throw Failure(description: "Published stale history")
        } catch is CancellationError {} catch is HubError {}
    default:
        try await refused("Unsafe history cursor accepted") { try await search.next(in: space, read: read) }
    }
    if mode == "generation" {
        try check(space.selection == nil && space.ready, "Pairing replacement did not revoke the old selection")
        return
    }
    if mode != "switch" {
        try check(space.detail?.messages.map(\.id) == detail.messages.map(\.id) && space.detail?.messagesStart == 205,
                  "Passive search mutated the current transcript")
    }
    try check(space.draft(owner) == "parked draft" && !space.busy && space.actionError == nil,
              "Passive search changed the draft or action state")
}

@MainActor private func statuslineSettingsChecks(_ endpoint: Origin) async throws {
    let space = Workspace(sample: false)
    space.inspector = []
    await space.connect(endpoint)
    defer { space.disconnect() }
    try check(space.ready && space.data.settings?.values.statusline == ["enabled": true, "computer": false, "sessionId": true],
              "Fixture must start with an enabled, customized statusline")
    guard let key = HubSetting(rawValue: "statusline") else {
        throw Failure(description: "Native shared settings cannot toggle the statusline")
    }
    for (argument, enabled) in [("off", false), ("on", true)] {
        let settings = try space.data.settings.unwrap()
        try check(await space.changeSetting(.value(key, argument), base: settings, epoch: space.epoch),
                  "Statusline \(argument) was not saved")
        try check(space.data.settings?.values.statusline == ["enabled": enabled, "computer": false, "sessionId": true],
                  "Statusline \(argument) ignored the toggle or reset existing items")
    }
}
