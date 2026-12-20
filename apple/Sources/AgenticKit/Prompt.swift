import Foundation

package enum Decision: Sendable {
    case permission(String), choices([String]), freeform(String), form([String: [String]])
    case plan(String), feedback(String), cancel
}

package struct Prompt: Decodable, Sendable, Hashable, Identifiable {
    package var id: String { requestId ?? "" }
    package struct Permission: Decodable, Sendable, Hashable {
        package let optionId, name, kind: String
    }
    package struct Plan: Decodable, Sendable, Hashable {
        package let provider, markdown: String
        package let actions: [String]
        package var terminalState, backend: String?
        package var nativeLabels: [String: String]?
        package var allowed: [String] {
            let known = provider == "copilot" ? ["interactive","exit_only","autopilot","autopilot_fleet"] :
                provider == "claude" ? ["approve_plan"] : []
            guard terminalState == nil, markdown.contains(where: { $0.isLetter || $0.isNumber }) else { return [] }
            return known.filter { actions.contains($0) }
        }
    }
    package struct Form: Decodable, Sendable, Hashable {
        package let fields: [Field]
    }
    package struct Field: Decodable, Sendable, Hashable {
        package struct Option: Decodable, Sendable, Hashable { package let value, label: String }
        package let name, title, type: String
        package let required: Bool
        package var description, format: String?
        package var options: [Option]?
        var minimum, maximum: Double?
        var minItems, maxItems, minLength, maxLength: Int?

        func value(_ entries: [String]) throws -> Any? {
            if entries.isEmpty || entries == [""] {
                guard !required else { throw HubError.invalidInput }
                return nil
            }
            guard entries.allSatisfy({ entry in
                entry.utf16.count <= 20_000 && (options?.contains { $0.value == entry } ?? true)
            }) else { throw HubError.invalidInput }
            if type == "array" {
                guard entries.count >= (minItems ?? 0), entries.count <= min(32, maxItems ?? 32)
                else { throw HubError.invalidInput }
                return entries
            }
            guard entries.count == 1, let first = entries.first else { throw HubError.invalidInput }
            switch type {
            case "boolean":
                guard let answer = Bool(first) else { throw HubError.invalidInput }
                return answer
            case "integer", "number":
                guard let number = Double(first), number.isFinite, number >= (minimum ?? -.infinity),
                      number <= (maximum ?? .infinity),
                      type != "integer" || (number.rounded() == number && abs(number) <= 9_007_199_254_740_991)
                else { throw HubError.invalidInput }
                return number
            case "string":
                guard first.utf16.count >= (minLength ?? 0), first.utf16.count <= (maxLength ?? 20_000)
                else { throw HubError.invalidInput }
                return first
            default: throw HubError.invalidInput
            }
        }
    }

    package var question, title, requestId, mcpServerName: String?
    package var content: String?
    package var choices: [String]?
    package var allowFreeform, multiSelect, answerInTerminal, stale: Bool?
    package var form: Form?
    package var planApproval: Plan?
    package var options: [Permission]?
    package var actionable: Bool {
        guard requestId.map(Hub.validID) == true, stale != true, answerInTerminal != true else { return false }
        if let planApproval { return !planApproval.allowed.isEmpty }
        if let options { return !options.isEmpty && Set(options.map(\.optionId)).count == options.count }
        if let form { return !form.fields.isEmpty && Set(form.fields.map(\.name)).count == form.fields.count }
        return choices?.isEmpty == false || allowFreeform == true
    }

    package func encode(_ decision: Decision) throws -> Data {
        guard actionable else { throw HubError.changed }
        var body: [String: Any] = ["wasFreeform": false, "answer": ""]
        switch decision {
        case .permission(let id) where options?.contains(where: { $0.optionId == id }) == true:
            body = ["optionId": id]
        case .plan(let action) where planApproval?.allowed.contains(action) == true:
            body["action"] = "accept"
            body["planAction"] = action
        case .feedback(let text) where planApproval != nil && planApproval?.backend != "terminal" && text.utf16.count <= 2_000:
            body["action"] = "decline"
            body["answer"] = text.trimmingCharacters(in: .whitespacesAndNewlines)
        case .form(let values) where form != nil:
            var fields = [String: Any]()
            for field in form?.fields ?? [] { fields[field.name] = try field.value(values[field.name] ?? []) }
            body["values"] = fields
            if mcpServerName == nil {
                body["answer"] = String(decoding: try JSONSerialization.data(withJSONObject: fields, options: .sortedKeys), as: UTF8.self)
            }
        case .cancel where form != nil: body["action"] = "cancel"
        case .choices(let selected) where form == nil && planApproval == nil && options == nil:
            guard !selected.isEmpty, selected.count <= 32, Set(selected).count == selected.count,
                  selected.allSatisfy({ choices?.contains($0) == true }), multiSelect == true || selected.count == 1
            else { throw HubError.invalidInput }
            if multiSelect == true { body["answers"] = selected }
            body["answer"] = selected.joined(separator: ", ")
        case .freeform(let text) where form == nil && planApproval == nil && options == nil && allowFreeform == true:
            guard Hub.valid(text, limit: 20_000) else { throw HubError.invalidInput }
            body["wasFreeform"] = true
            body["answer"] = text.trimmingCharacters(in: .whitespacesAndNewlines)
        default: throw HubError.invalidInput
        }
        let data = try JSONSerialization.data(withJSONObject: body)
        guard data.count <= 1_048_576, ((body["answer"] as? String)?.utf16.count ?? 0) <= 20_000
        else { throw HubError.invalidInput }
        return data
    }
}

extension Session {
    package var phoneQuestion: Prompt? {
        guard pendingPermission == nil, let question = pendingUserInput, question.actionable,
              question.planApproval == nil, question.options == nil, question.form == nil,
              question.mcpServerName == nil, question.question?.isEmpty == false else { return nil }
        return question
    }
}

extension Decision {
    var isPhoneAnswer: Bool {
        switch self {
        case .freeform, .choices: true
        default: false
        }
    }
}

extension Workspace {
    package func respond(_ decision: Decision, to prompt: Prompt, in target: Target) async -> Bool {
        guard let key = target.key, selection == target, detail?.prompt == prompt, detailError == nil,
              prompt.actionable else { return false }
        #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
        if isSample {
            guard detail?.phoneQuestion == prompt, decision.isPhoneAnswer,
                  (try? prompt.encode(decision)) != nil,
                  let index = data.sessions.firstIndex(where: { $0.key == key }) else { return false }
            let answer: String
            switch decision {
            case .choices(let values): answer = values.joined(separator: ", ")
            case .freeform(let text): answer = text
            default: return false
            }
            data.sessions[index].messages.append(Sample.message("user", answer))
            data.sessions[index].pendingUserInput = nil
            data.sessions[index].status = "idle"
            detail = data.sessions[index]
            return true
        }
        #endif
        let result: Session? = await action(target) { hub in
            if hub.policy == .phone, self.detail?.phoneQuestion != prompt { throw HubError.readOnly }
            let latest = try await hub.detail(key)
            guard latest.prompt == prompt, self.selection == target, self.detail?.prompt == prompt,
                  self.data.generation(key.computer) == target.generation else { throw HubError.changed }
            return try await hub.reply(decision, prompt: prompt, latest: latest, owner: target)
        }
        guard let result, selection == target else { return false }
        _ = applyWindow(result, tail: false)
        await refresh()
        return true
    }
}
