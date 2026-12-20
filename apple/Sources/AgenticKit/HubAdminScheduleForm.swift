import Foundation

package struct HubScheduleForm: Sendable {
    package let computerId: String
    let generation: String?
    private var original: HubSchedule.Recurrence?
    package var name = "", prompt = "", folder = ""
    package var time = "09:00", timezone = TimeZone.current.identifier, frequency = "daily"
    package var onceAt = Date(timeIntervalSince1970: (Date.now.timeIntervalSince1970 / 60).rounded(.up) * 60 + 3600)
    package var intervalMinutes = "60", windowStart = "", windowEnd = ""
    package var days = [1]
    package var expression = "0 9 * * MON-FRI"

    package init(_ computer: Computer) {
        computerId = computer.id
        generation = computer.lifecycleGeneration
    }

    package init(_ schedule: HubSchedule) {
        computerId = schedule.target.computerId
        generation = schedule.target.lifecycleGeneration
        name = schedule.name
        prompt = schedule.prompt
        folder = schedule.target.folder
        timezone = schedule.timezone
        let value = schedule.recurrence
        original = value
        frequency = value.type
        time = value.time ?? time
        if let date = value.instant { onceAt = date }
        if let minutes = value.minutes { intervalMinutes = String(minutes) }
        windowStart = value.windowStart ?? ""
        windowEnd = value.windowEnd ?? ""
        days = value.days ?? days
        expression = value.expression ?? expression
    }

    package var recurrence: HubSchedule.Recurrence {
        switch frequency {
        case "once":
            let at = original?.instant == onceAt ? original?.at : onceAt.ISO8601Format()
            return .init(type: frequency, at: at)
        case "hourly":
            let minutes = Int(intervalMinutes) ?? 0
            let hours = original?.minutes == minutes ? original?.everyHours : Double(minutes) / 60
            return .init(type: frequency, windowStart: windowStart.isEmpty ? nil : windowStart,
                         windowEnd: windowEnd.isEmpty ? nil : windowEnd, everyHours: hours)
        case "weekly": return .init(type: frequency, time: time, days: days)
        case "cron": return .init(type: frequency, expression: expression)
        default: return .init(type: frequency, time: time)
        }
    }

    package func changed(from item: HubSchedule) -> Bool {
        item.name != name || item.prompt != prompt || item.timezone != timezone || item.recurrence != recurrence
    }

    package var valid: Bool { validForSave(editing: nil) }

    package func validForSave(editing item: HubSchedule?) -> Bool {
        Hub.validID(computerId) && generation.map(Hub.validID) == true &&
        Hub.valid(name, limit: 200) && name == name.trimmingCharacters(in: .whitespacesAndNewlines) &&
        name.rangeOfCharacter(from: .controlCharacters) == nil && Hub.valid(prompt, limit: 20_000) &&
        Hub.valid(folder, limit: 4096) && folder.rangeOfCharacter(from: .controlCharacters) == nil &&
        timingError(editing: item) == nil
    }

    package func timingError(editing item: HubSchedule?) -> String? {
        // The hub's ICU may recognize IANA aliases missing from the local time-zone catalogue.
        guard !timezone.isEmpty, timezone == timezone.trimmingCharacters(in: .whitespacesAndNewlines),
              !timezone.hasPrefix("+"), !timezone.hasPrefix("-"),
              timezone == item?.timezone || TimeZone(identifier: timezone) != nil else {
            return "Enter an IANA time zone, such as America/Los_Angeles."
        }
        switch frequency {
        case "once":
            if recurrence == item?.recurrence, timezone == item?.timezone { return nil }
            if onceAt <= .now { return "Choose a future date and time." }
        case "daily", "weekdays", "weekly":
            if Self.minute(time) == nil { return "Use 24-hour time, from 00:00 through 23:59." }
            if frequency == "weekly", days.isEmpty || Set(days).count != days.count || !days.allSatisfy((0...6).contains) {
                return "Choose at least one weekday."
            }
        case "hourly":
            guard let step = Int(intervalMinutes), (15...1440).contains(step) else {
                return "Enter an interval of 15 to 1,440 whole minutes."
            }
            guard let start = Self.minute(windowStart.isEmpty ? "00:00" : windowStart),
                  let end = windowEnd.isEmpty || windowEnd == "24:00" ? 1440 : Self.minute(windowEnd) else {
                return "Use HH:mm for the window. Only the end can be 24:00."
            }
            let duration = (end - start + 1439) % 1440 + 1
            if 1440 - ((duration - 1) / step) * step < 15 { return "Leave 15 minutes before the next window." }
        case "cron":
            guard validCron(expression) else { return "Use five valid cron fields with occurrences at least 15 minutes apart." }
        default: return "This recurrence is not supported."
        }
        return nil
    }

    private static func minute(_ value: String) -> Int? {
        guard value.wholeMatch(of: /([01][0-9]|2[0-3]):[0-5][0-9]/) != nil,
              let hours = Int(value.prefix(2)), let minutes = Int(value.suffix(2)) else { return nil }
        return hours * 60 + minutes
    }
}

extension HubSchedule.Recurrence {
    fileprivate var instant: Date? {
        guard let at else { return nil }
        return (try? Date(at, strategy: .iso8601.time(includingFractionalSeconds: true))) ?? (try? Date(at, strategy: .iso8601))
    }
    fileprivate var minutes: Int? { everyHours.flatMap { Int(exactly: ($0 * 60).rounded()) } }

    package func summary(in timezone: String) -> String {
        if type == "once" {
            guard let instant, let zone = TimeZone(identifier: timezone) else { return "Once · \(at ?? "—")" }
            let date = DateFormatter()
            date.locale = Locale(identifier: "en_US_POSIX")
            date.timeZone = zone
            date.dateFormat = "yyyy-MM-dd HH:mm:ss"
            return "Once · \(date.string(from: instant)) \(timezone) (\(at ?? ""))"
        }
        let label = switch type {
        case "hourly": "Every \(minutes.map(String.init) ?? "—") min · \(windowStart ?? "00:00")–\(windowEnd ?? "24:00")"
        case "weekly": "\(Self.dayLabels.indices.filter { days?.contains($0) == true }.map { Self.dayLabels[$0] }.joined(separator: ", ")) · \(time ?? "—")"
        case "cron": "Cron · \(expression ?? "—")"
        default: "\(type.capitalized) · \(time ?? "—")"
        }
        return "\(label) · \(timezone)"
    }

    package static let dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
}

// Check the hub's five-field grammar and within-day spacing here. The hub remains
// authoritative for calendar feasibility and daylight-saving transitions.
private func validCron(_ expression: String) -> Bool {
    guard expression.utf16.count <= 1000 else { return false }
    let fields = expression.uppercased().split(whereSeparator: \.isWhitespace)
    guard fields.count == 5 else { return false }
    func parse(_ field: Substring, _ bounds: ClosedRange<Int>, _ names: [String] = []) -> [Int]? {
        func number(_ text: Substring) -> Int? {
            if let index = names.firstIndex(of: String(text)) { return index + bounds.lowerBound }
            guard text.wholeMatch(of: /[0-9]+/) != nil, let value = Int(text), bounds.contains(value) else { return nil }
            return value
        }
        var values = Set<Int>()
        for part in field.split(separator: ",", omittingEmptySubsequences: false) {
            let parts = part.split(separator: "/", omittingEmptySubsequences: false)
            guard (1...2).contains(parts.count) else { return nil }
            let step = parts.count == 2 ? parts[1] : "1"
            guard step.wholeMatch(of: /[0-9]+/) != nil, let strideValue = Int(step),
                  (1...9_007_199_254_740_991).contains(strideValue) else { return nil }
            let range = parts[0].split(separator: "-", omittingEmptySubsequences: false)
            guard (1...2).contains(range.count),
                  let first = parts[0] == "*" ? bounds.lowerBound : number(range[0]),
                  let last = range.count == 2 ? number(range[1]) : parts[0] == "*" || parts.count == 2 ? bounds.upperBound : first,
                  first <= last else { return nil }
            values.formUnion(stride(from: first, through: last, by: strideValue))
        }
        return values.sorted()
    }
    let months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
    guard let minutes = parse(fields[0], 0...59), let hours = parse(fields[1], 0...23),
          parse(fields[2], 1...31) != nil, parse(fields[3], 1...12, months) != nil,
          parse(fields[4], 0...7, ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]) != nil else { return false }
    let times = hours.flatMap { hour in minutes.map { hour * 60 + $0 } }
    return zip(times, times.dropFirst()).allSatisfy { $1 - $0 >= 15 }
}
