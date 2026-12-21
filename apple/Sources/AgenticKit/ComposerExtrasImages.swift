import Foundation
import ImageIO
import PDFKit
import UniformTypeIdentifiers

extension Attachment {
    static let imageFiles: [String: UTType] = [
        "jpg": .jpeg, "jpeg": .jpeg, "png": .png, "gif": .gif, "webp": .webP
    ]
    package static let pasteTypes: [UTType] = [.fileURL, .png, .jpeg, .tiff, .gif, .webP]

    @concurrent package static func transferred(_ data: Data, type: UTType, tunnel: Bool, oracle: Bool) async throws -> Self {
        if type == .fileURL {
            guard data.count <= 32_768, let text = String(data: data, encoding: .utf8),
                  let url = URL(string: text, encodingInvalidCharacters: false), localFile(url)
            else { throw HubError.invalidAttachment }
            return try await selected(url, tunnel: tunnel, oracle: oracle)
        }
        return try await pastedImage(data, type: type, tunnel: tunnel, oracle: oracle)
    }

    package static func imported(name: String, bytes: Data, tunnel: Bool, oracle: Bool = false) throws -> Self {
        if let type = imageFiles[(name as NSString).pathExtension.lowercased()] {
            _ = try imageSource(bytes, as: type, tunnel: tunnel, use: .upload)
        }
        return try Self(name: name, bytes: bytes, tunnel: tunnel, oracle: oracle)
    }

    fileprivate enum ImageUse { case paste, upload, thumbnail }

    fileprivate static func imageSource(_ bytes: Data, as type: UTType, tunnel: Bool, use: ImageUse) throws -> CGImageSource {
        guard !bytes.isEmpty, bytes.count <= (tunnel ? 16_000_000 : 25 * 1024 * 1024),
              pasteTypes.contains(type), type != .fileURL else { throw HubError.invalidAttachment }
        var options: [CFString: Any] = [kCGImageSourceShouldCache: false]
        #if compiler(>=6.4)
        if #available(macOS 27, iOS 27, *) { options[kCGImageSourceAllowableTypes] = [type.identifier] }
        #endif
        guard let source = CGImageSourceCreateWithData(bytes as CFData, options as CFDictionary),
              CGImageSourceGetType(source) as String? == type.identifier,
              CGImageSourceGetStatus(source) == .statusComplete else { throw HubError.invalidAttachment }
        // A thumbnail consumes only frame zero. Uploads still validate the entire animation.
        let count = CGImageSourceGetCount(source)
        let frames = use == .thumbnail ? min(1, count) : count
        guard frames == 1 || (use == .upload && (2...256).contains(frames)) else { throw HubError.invalidAttachment }
        let maxDimension = use == .thumbnail ? 32_768 : 8192
        var budget = 16_777_216
        for index in 0..<frames {
            guard let properties = CGImageSourceCopyPropertiesAtIndex(source, index, options as CFDictionary) as? [CFString: Any],
                  let width = properties[kCGImagePropertyPixelWidth] as? Int,
                  let height = properties[kCGImagePropertyPixelHeight] as? Int,
                  (1...maxDimension).contains(width), (1...maxDimension).contains(height), width * height <= budget
            else { throw HubError.invalidAttachment }
            budget -= width * height
        }
        return source
    }

    @concurrent package static func pastedImage(_ data: Data, type: UTType, tunnel: Bool, oracle: Bool = false) async throws -> Self {
        try Task.checkCancellation()
        let source = try imageSource(data, as: type, tunnel: tunnel, use: .paste)
        // Flatten orientation and copy only rendered pixels, never clipboard metadata or extra payloads.
        guard let frame = CGImageSourceCreateThumbnailAtIndex(source, 0, [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 8192,
            kCGImageSourceShouldCacheImmediately: true
        ] as CFDictionary), CGImageSourceGetStatusAtIndex(source, 0) == .statusComplete,
              (1...8192).contains(frame.width), (1...8192).contains(frame.height),
              frame.width * frame.height <= 16_777_216,
              let space = CGColorSpace(name: CGColorSpace.sRGB),
              let canvas = CGContext(data: nil, width: frame.width, height: frame.height, bitsPerComponent: 8,
                                     bytesPerRow: 0, space: space,
                                     bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
        else { throw HubError.invalidAttachment }
        canvas.draw(frame, in: CGRect(x: 0, y: 0, width: frame.width, height: frame.height))
        try Task.checkCancellation()
        let png = NSMutableData()
        guard let image = canvas.makeImage(),
              let destination = CGImageDestinationCreateWithData(png, UTType.png.identifier as CFString, 1, nil)
        else { throw HubError.invalidAttachment }
        CGImageDestinationAddImage(destination, image, nil)
        guard CGImageDestinationFinalize(destination) else { throw HubError.invalidAttachment }
        return try Self(name: "Pasted image.png", bytes: png as Data, tunnel: tunnel, oracle: oracle)
    }
}

extension Preview {
    @concurrent package func pageText(_ index: Int) async -> String? {
        guard kind == "pdf", !Task.isCancelled, let data = binary, let pdf = PDFDocument(data: data),
              !pdf.isLocked, pdf.allowsCopying, (0..<pdf.pageCount).contains(index),
              let text = pdf.page(at: index)?.string, !text.isEmpty, text.utf8.count <= 2 * 1024 * 1024
        else { return nil }
        return text
    }

    @concurrent package func renderPage(_ index: Int) async -> (image: CGImage, pages: Int)? {
        guard !Task.isCancelled, kind == "pdf", let bytes = binary,
              let provider = CGDataProvider(data: bytes as CFData), let pdf = CGPDFDocument(provider),
              pdf.isUnlocked, (0..<pdf.numberOfPages).contains(index), let page = pdf.page(at: index + 1)
        else { return nil }
        let box = page.getBoxRect(.cropBox)
        guard box.width.isFinite, box.height.isFinite, box.width > 0, box.height > 0,
              box.origin.x.isFinite, box.origin.y.isFinite else { return nil }
        let rotated = page.rotationAngle % 180 != 0
        let scale = 1280 / max(box.width, box.height)
        guard scale.isFinite else { return nil }
        let width = max(1, min(1280, ((rotated ? box.height : box.width) * scale).rounded()))
        let height = max(1, min(1280, ((rotated ? box.width : box.height) * scale).rounded()))
        let bounds = CGRect(x: 0, y: 0, width: rotated ? box.height : box.width,
                            height: rotated ? box.width : box.height)
        guard !Task.isCancelled, let canvas = CGContext(data: nil, width: Int(width), height: Int(height),
            bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        // CoreGraphics' page transform only scales down. Map points to pixels separately.
        canvas.scaleBy(x: scale, y: scale)
        canvas.setFillColor(gray: 1, alpha: 1)
        canvas.fill(bounds)
        canvas.concatenate(page.getDrawingTransform(.cropBox, rect: bounds, rotate: 0, preserveAspectRatio: true))
        canvas.drawPDFPage(page)
        guard !Task.isCancelled, let image = canvas.makeImage() else { return nil }
        return (image, pdf.numberOfPages)
    }

    @concurrent package func rasterThumbnail() async -> CGImage? {
        guard !Task.isCancelled, kind == "image",
              let type = Attachment.imageFiles[(path as NSString).pathExtension.lowercased()], let bytes = binary,
              bytes.count <= 10 * 1024 * 1024,
              let source = try? Attachment.imageSource(bytes, as: type, tunnel: false, use: .thumbnail) else { return nil }
        return CGImageSourceCreateThumbnailAtIndex(source, 0, [
            kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 1280, kCGImageSourceShouldCacheImmediately: true
        ] as CFDictionary)
    }
}
