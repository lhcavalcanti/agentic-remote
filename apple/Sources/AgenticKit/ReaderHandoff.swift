import Foundation

extension Workspace {
    package func referenceProblem(_ file: Preview, in scope: ReadingScope) -> String? {
        guard let owner = scope.owner.target, let row = detail, owner.key == row.key, owner == selection else {
            return "Open a session to ask about this file."
        }
        guard !sideThread(owner).open else { return "Return to your message before adding a file." }
        if scope.knowledge, let root = knowledge?.root {
            guard root.computerId == row.computerId else { return "Open a session on \(root.computerName) to ask about this file." }
        }
        guard data.current(row.computerId) else { return "Reconnect \(row.computerName) to ask about this file." }
        guard scope.current(self), detailError == nil else { return "Refresh the document and its folder before continuing." }
        guard !blocked(owner), !actionUncertain else { return "Check pending delivery first." }
        guard !busy, voice?.target != owner else { return "Finish the current operation first." }
        guard referencePath(file, in: scope) != nil else { return "A verified path is unavailable." }
        return nil
    }

    private func referencePath(_ file: Preview, in scope: ReadingScope) -> String? {
        guard ReadingLink.valid(file.path), let row = detail else { return nil }
        let base: String
        if scope.knowledge {
            guard let binding = knowledge, let root = binding.root, root.computerId == row.computerId else { return nil }
            let nested = binding.rootPath ?? "."
            guard nested == "." || ReadingLink.valid(nested) else { return nil }
            base = binding.knowledgeBasePath ?? knowledgePath(root.path, nested)
        } else { base = row.cwd }
        let path = knowledgePath(base, file.path)
        guard base.hasPrefix("/") || base.firstMatch(of: /^[A-Za-z]:[\\\/]/) != nil,
              !path.contains("`"), path.rangeOfCharacter(from: .controlCharacters) == nil else { return nil }
        return path
    }

    @discardableResult
    package func appendReference(_ file: Preview, in scope: ReadingScope, ask: Bool, passage: String? = nil) -> Bool {
        guard let owner = scope.owner.target, referenceProblem(file, in: scope) == nil,
              let path = referencePath(file, in: scope) else { return false }
        let existing = draft(owner)
        let text = ask ? "Please review `\(path)` and help me with it." : "File: `\(path)`"
        let next = existing + (existing.isEmpty ? "" : existing.hasSuffix("\n") ? "\n" : "\n\n") +
            text + (passage.map { "\n" + $0 } ?? "")
        guard next.utf16.count <= 200_000 else { return false }
        edit(next, for: owner)
        return draft(owner) == next
    }
}
